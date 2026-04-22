import { pool } from "./pool.js";

export interface PersistBusinessRuleInput {
  sourceUrl: string;
  pageTitle: string;
  chunkId: string;
  sourceChunkId: string;
  ruleType: "safety" | "operation" | "transport" | "recommendation" | "restriction";
  scope: "product" | "category" | "general";
  productName: string | null;
  category: string | null;
  condition: string;
  action: string;
  intent: string;
  context: string;
  reason: string;
  keywords: string[];
  applicability: string;
  fullText: string;
  evidenceText: string;
  schemaVersion: string;
  confidence: number;
  normalizedHash: string;
  semanticHash: string;
}

export async function insertBusinessRule(input: PersistBusinessRuleInput): Promise<boolean> {
  const query = `
    INSERT INTO business_rules (
      source_url,
      page_title,
      chunk_id,
      source_chunk_id,
      rule_type,
      scope,
      product_name,
      category,
      condition,
      action,
      intent,
      context,
      reason,
      keywords,
      applicability,
      full_text,
      evidence_text,
      schema_version,
      confidence,
      normalized_hash,
      semantic_hash
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
    ON CONFLICT DO NOTHING
    RETURNING id
  `;

  const result = await pool.query(query, [
    input.sourceUrl,
    input.pageTitle,
    input.chunkId,
    input.sourceChunkId,
    input.ruleType,
    input.scope,
    input.productName,
    input.category,
    input.condition,
    input.action,
    input.intent,
    input.context,
    input.reason,
    input.keywords,
    input.applicability,
    input.fullText,
    input.evidenceText,
    input.schemaVersion,
    input.confidence,
    input.normalizedHash,
    input.semanticHash
  ]);

  return (result.rowCount ?? 0) > 0;
}

export async function listBusinessRules(limit = 200): Promise<unknown[]> {
  const query = `
    SELECT
      id,
      source_url,
      page_title,
      chunk_id,
      source_chunk_id,
      rule_type,
      scope,
      product_name,
      category,
      condition,
      action,
      intent,
      context,
      reason,
      keywords,
      applicability,
      full_text,
      evidence_text,
      schema_version,
      confidence,
      created_at
    FROM business_rules
    ORDER BY created_at DESC
    LIMIT $1
  `;

  const result = await pool.query(query, [limit]);
  return result.rows;
}
