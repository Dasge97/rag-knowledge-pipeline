import type { RawExtractedRule } from "./outputSchema.js";
import { normalizeWhitespace } from "../utils/fs.js";
import { JobMetadata } from "../types/index.js";

type RuleType = "safety" | "operation" | "transport" | "recommendation" | "restriction";
type ScopeType = "product" | "category" | "general";

const STOPWORDS = new Set([
  "de",
  "la",
  "el",
  "y",
  "en",
  "para",
  "con",
  "por",
  "los",
  "las",
  "un",
  "una",
  "que",
  "del",
  "al"
]);

function cleanText(value: string | null | undefined): string {
  return normalizeWhitespace(value ?? "");
}

function detectRuleType(text: string): RuleType {
  const lower = text.toLowerCase();
  if (/seguridad|riesgo|freno|bloque|proteccion|accidente/.test(lower)) return "safety";
  if (/transporte|envio|embalaje|carga en vehiculo/.test(lower)) return "transport";
  if (/recomienda|aconseja|ideal|mejor opcion|suger/.test(lower)) return "recommendation";
  if (/no se permite|prohibido|limite|maximo|minimo|debe evitar/.test(lower)) return "restriction";
  return "operation";
}

function detectScope(sourceUrl: string, productName: string, category: string): ScopeType {
  if (productName) return "product";
  if (category) return "category";
  if (/\/producto\//.test(sourceUrl)) return "product";
  if (/\/categoria\//.test(sourceUrl) || /\/category\//.test(sourceUrl)) return "category";
  return "general";
}

function inferProductName(sourceUrl: string, pageTitle: string): string {
  const fromTitle = pageTitle.split("|")[0]?.trim() ?? "";
  if (fromTitle && /producto|elevador|ref\.|modelo|series?/i.test(fromTitle)) {
    return fromTitle;
  }

  const productSlug = sourceUrl.match(/\/producto\/([^/?#]+)/i)?.[1];
  if (!productSlug) return "";
  return productSlug.replace(/-/g, " ").trim();
}

function inferCategory(sourceUrl: string): string {
  const fromCategoryPath = sourceUrl.match(/\/(?:categoria|category)\/([^/?#]+)/i)?.[1];
  if (!fromCategoryPath) return "";
  return fromCategoryPath.replace(/-/g, " ").trim();
}

function buildKeywords(text: string, extra: string[]): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñü\s]/gi, " ")
    .split(/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 2 && !STOPWORDS.has(part));

  const merged = [...extra.map((item) => item.toLowerCase().trim()), ...tokens]
    .filter((item) => item.length > 1)
    .slice(0, 24);

  return [...new Set(merged)].slice(0, 12);
}

function isLowValueRule(condition: string, action: string, fullText: string): boolean {
  if (condition.length < 6 || action.length < 6 || fullText.length < 12) return true;
  const lower = `${condition} ${action} ${fullText}`.toLowerCase();
  if (/haz clic|leer mas|mas info|contacta|suscribete/.test(lower)) return true;
  if (!/(si|cuando|debe|deben|evitar|permit|prohib|recomiend|maxim|minim|obligatorio)/.test(lower)) return true;
  return false;
}

function buildIntent(ruleType: RuleType, action: string): string {
  switch (ruleType) {
    case "safety":
      return `Evitar riesgos operativos aplicando la accion: ${action}.`;
    case "transport":
      return `Asegurar un transporte correcto y sin danos mediante: ${action}.`;
    case "recommendation":
      return `Guiar una decision de uso o compra aplicando: ${action}.`;
    case "restriction":
      return `Evitar usos fuera de limite imponiendo: ${action}.`;
    default:
      return `Estandarizar la operacion aplicando: ${action}.`;
  }
}

function buildReason(ruleType: RuleType): string {
  switch (ruleType) {
    case "safety":
      return "Existe por seguridad operativa y prevencion de incidentes.";
    case "transport":
      return "Existe para proteger el equipo durante logistica y manipulacion.";
    case "recommendation":
      return "Existe para mejorar resultados comerciales y experiencia de uso.";
    case "restriction":
      return "Existe para respetar limites tecnicos y evitar uso incorrecto.";
    default:
      return "Existe para mantener consistencia en la operacion del producto.";
  }
}

function buildApplicability(scope: ScopeType, productName: string, category: string): string {
  if (scope === "product") return `Aplica al producto ${productName}.`;
  if (scope === "category") return `Aplica a la categoria ${category}.`;
  return "Aplica de forma general salvo indicacion especifica en producto/categoria.";
}

function computeConfidence(keywords: string[], hasIntent: boolean, hasContext: boolean): number {
  let score = 0.55;
  if (keywords.length >= 4) score += 0.15;
  if (hasIntent) score += 0.15;
  if (hasContext) score += 0.1;
  return Math.min(0.98, Number(score.toFixed(2)));
}

export interface RefinedRule {
  rule_type: RuleType;
  scope: ScopeType;
  product_name: string | null;
  category: string | null;
  condition: string;
  action: string;
  intent: string;
  context: string;
  reason: string;
  keywords: string[];
  full_text: string;
  source_url: string;
  schema_version: string;
  confidence: number;
  applicability: string;
  evidence_text: string;
}

export function refineExtractedRule(candidate: RawExtractedRule, metadata: JobMetadata): RefinedRule | null {
  const condition = cleanText(candidate.condition);
  const action = cleanText(candidate.action);
  const fullTextRaw = cleanText(candidate.full_text);

  const productName = cleanText((candidate.product_name as string | null) ?? null) || inferProductName(metadata.sourceUrl, metadata.pageTitle);
  const category = cleanText((candidate.category as string | null) ?? null) || inferCategory(metadata.sourceUrl);
  const sourceUrl = cleanText(candidate.source_url) || metadata.sourceUrl;

  const scope = detectScope(sourceUrl, productName, category);
  const ruleType = detectRuleType([condition, action, fullTextRaw, cleanText(candidate.reason)].join(" "));

  const fullText =
    fullTextRaw ||
    `Si ${condition.toLowerCase()}, entonces ${action.toLowerCase()}.`;

  if (isLowValueRule(condition, action, fullText)) {
    return null;
  }

  const context = cleanText(candidate.context) || `La regla aplica cuando: ${condition}.`;
  const intent = cleanText(candidate.intent) || buildIntent(ruleType, action);
  const reason = cleanText(candidate.reason) || buildReason(ruleType);
  const evidenceText = cleanText(fullTextRaw || candidate.full_text || fullText);

  const providedKeywords = Array.isArray(candidate.keywords)
    ? candidate.keywords.map((item) => cleanText(item)).filter((item) => item.length > 1)
    : [];

  const keywords = buildKeywords(`${condition} ${action} ${intent} ${reason}`, providedKeywords);
  if (keywords.length < 2) {
    return null;
  }

  const confidence = computeConfidence(keywords, intent.length > 10, context.length > 10);

  return {
    rule_type: ruleType,
    scope,
    product_name: scope === "product" ? productName || null : null,
    category: scope === "category" ? category || null : null,
    condition,
    action,
    intent,
    context,
    reason,
    keywords,
    full_text: fullText,
    source_url: sourceUrl,
    schema_version: "2.0",
    confidence,
    applicability: buildApplicability(scope, productName, category),
    evidence_text: evidenceText
  };
}
