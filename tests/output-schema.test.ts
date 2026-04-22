import { describe, expect, it } from "vitest";
import { extractedRulesArraySchema } from "../src/processor/outputSchema.js";

describe("output schema", () => {
  it("accepts valid extraction output", () => {
    const valid = [
      {
        condition: "Si el cliente es nuevo",
        action: "aplicar descuento del 10%",
        full_text: "Si el cliente es nuevo, aplicar descuento del 10%."
      }
    ];

    const parsed = extractedRulesArraySchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid output fields", () => {
    const invalid = [{ condition: "ok", action: "", full_text: "ok" }];
    const parsed = extractedRulesArraySchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });
});
