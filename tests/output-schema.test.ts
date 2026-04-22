import { describe, expect, it } from "vitest";
import { extractedRuleSchema, extractedRulesArraySchema } from "../src/processor/outputSchema.js";

describe("output schema", () => {
  it("accepts valid raw extraction output", () => {
    const valid = [
      {
        rule_type: "safety",
        scope: "product",
        product_name: "Elevador ELC-725",
        category: null,
        condition: "Si el cliente es nuevo",
        action: "aplicar descuento del 10%",
        intent: "Impulsar conversion comercial",
        context: "Primera compra del cliente",
        reason: "Captacion de cliente",
        keywords: ["cliente", "descuento"],
        full_text: "Si el cliente es nuevo, aplicar descuento del 10%.",
        source_url: "https://example.com/producto/elc-725"
      }
    ];

    const parsed = extractedRulesArraySchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it("accepts valid enriched output after refiner", () => {
    const enriched = {
      rule_type: "safety",
      scope: "product",
      product_name: "Elevador ELC-725",
      category: null,
      condition: "Si la carga supera el limite, detener la elevacion",
      action: "interrumpir el uso y reducir carga antes de continuar",
      intent: "Evitar riesgo mecanico durante operacion",
      context: "Operacion del elevador con carga en plataforma",
      reason: "Proteccion de operador y equipo",
      keywords: ["carga", "seguridad", "elevador"],
      full_text: "Si la carga supera el limite, se debe interrumpir el uso y reducir la carga.",
      source_url: "https://example.com/producto/elc-725",
      schema_version: "2.0",
      confidence: 0.85,
      applicability: "Aplica al producto Elevador ELC-725.",
      evidence_text: "Si la carga supera el limite, detener la elevacion."
    };

    const parsed = extractedRuleSchema.safeParse(enriched);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid scope/product consistency", () => {
    const invalid = {
      rule_type: "operation",
      scope: "product",
      product_name: null,
      category: null,
      condition: "Cuando se monta el equipo",
      action: "seguir el manual de montaje paso a paso",
      intent: "Evitar errores de montaje",
      context: "Inicio de instalacion",
      reason: "Garantizar estabilidad estructural",
      keywords: ["montaje", "manual"],
      full_text: "Cuando se monta el equipo, se debe seguir el manual paso a paso.",
      source_url: "https://example.com/producto/elc-725",
      schema_version: "2.0",
      confidence: 0.72,
      applicability: "Aplica al producto.",
      evidence_text: "seguir el manual de montaje"
    };

    const parsed = extractedRuleSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });
});
