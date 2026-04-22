import { describe, expect, it } from "vitest";
import { refineExtractedRule } from "../src/processor/ruleRefiner.js";

describe("rule refiner", () => {
  const metadata = {
    jobId: "job-1",
    sourceUrl: "https://example.com/producto/elevador-elc-725",
    pageTitle: "Elevador ELC-725 | GUIL",
    chunkId: "chunk-a",
    ordinal: 0,
    createdAt: new Date().toISOString(),
    retries: 0
  };

  it("enriches and classifies rule candidates", () => {
    const refined = refineExtractedRule(
      {
        condition: "si la carga supera el limite",
        action: "detener la maniobra",
        full_text: "si la carga supera el limite, detener la maniobra"
      },
      metadata
    );

    expect(refined).not.toBeNull();
    expect(refined?.scope).toBe("product");
    expect(refined?.product_name).toContain("Elevador");
    expect(refined?.keywords.length).toBeGreaterThanOrEqual(2);
    expect(refined?.schema_version).toBe("2.0");
  });

  it("drops low-value non-actionable rules", () => {
    const refined = refineExtractedRule(
      {
        condition: "mas informacion",
        action: "haz clic",
        full_text: "haz clic para mas informacion"
      },
      metadata
    );

    expect(refined).toBeNull();
  });

  it("normalizes fragmented language into clean text", () => {
    const refined = refineExtractedRule(
      {
        condition: "  si   la   carga     supera limite ",
        action: "  detener   maniobra  ",
        full_text: "  si la carga supera limite, detener maniobra  "
      },
      metadata
    );

    expect(refined).not.toBeNull();
    expect(refined?.condition).toBe("si la carga supera limite");
    expect(refined?.action).toBe("detener maniobra");
    expect(refined?.full_text).toContain("si la carga supera limite");
  });
});
