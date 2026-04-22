import { beforeEach, describe, expect, it, vi } from "vitest";

const queryMock = vi.fn();

vi.mock("../src/db/pool.js", () => ({
  pool: {
    query: queryMock
  }
}));

describe("businessRulesRepository", () => {
  beforeEach(() => {
    queryMock.mockReset();
  });

  it("persists enriched rule fields", async () => {
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1 }] });
    const { insertBusinessRule } = await import("../src/db/businessRulesRepository.js");

    const inserted = await insertBusinessRule({
      sourceUrl: "https://example.com/producto/elc-725",
      pageTitle: "ELC-725",
      chunkId: "chunk-1",
      sourceChunkId: "chunk-1",
      ruleType: "safety",
      scope: "product",
      productName: "Elevador ELC-725",
      category: null,
      condition: "Si la carga supera el limite",
      action: "detener la operacion",
      intent: "Evitar riesgo mecanico",
      context: "Uso de plataforma de elevacion",
      reason: "Proteccion de operario",
      keywords: ["carga", "seguridad", "elevador"],
      applicability: "Aplica al producto Elevador ELC-725.",
      fullText: "Si la carga supera el limite, se debe detener la operacion.",
      evidenceText: "si la carga supera el limite",
      schemaVersion: "2.0",
      confidence: 0.91,
      normalizedHash: "hash-1",
      semanticHash: "semantic-1"
    });

    expect(inserted).toBe(true);
    const sql = String(queryMock.mock.calls[0]?.[0] ?? "");
    expect(sql).toContain("rule_type");
    expect(sql).toContain("scope");
    expect(sql).toContain("keywords");
    expect(sql).toContain("semantic_hash");
  });

  it("lists enriched fields for downstream retrieval", async () => {
    queryMock.mockResolvedValueOnce({
      rowCount: 1,
      rows: [
        {
          id: 10,
          source_url: "https://example.com/producto/elc-725",
          page_title: "ELC-725",
          chunk_id: "chunk-1",
          source_chunk_id: "chunk-1",
          rule_type: "safety",
          scope: "product",
          product_name: "Elevador ELC-725",
          category: null,
          condition: "Si la carga supera el limite",
          action: "detener la operacion",
          intent: "Evitar riesgo mecanico",
          context: "Uso de plataforma de elevacion",
          reason: "Proteccion de operario",
          keywords: ["carga", "seguridad"],
          applicability: "Aplica al producto Elevador ELC-725.",
          full_text: "Si la carga supera el limite, se debe detener la operacion.",
          evidence_text: "si la carga supera el limite",
          schema_version: "2.0",
          confidence: 0.91,
          created_at: new Date().toISOString()
        }
      ]
    });

    const { listBusinessRules } = await import("../src/db/businessRulesRepository.js");
    const rows = await listBusinessRules(1);

    expect(rows).toHaveLength(1);
    expect((rows[0] as { rule_type: string }).rule_type).toBe("safety");
    expect((rows[0] as { scope: string }).scope).toBe("product");

    const sql = String(queryMock.mock.calls[0]?.[0] ?? "");
    expect(sql).toContain("rule_type");
    expect(sql).toContain("schema_version");
    expect(sql).toContain("confidence");
  });
});
