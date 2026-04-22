import { describe, expect, it } from "vitest";
import { createChunks } from "../src/chunker/chunkerService.js";

describe("chunker", () => {
  it("creates chunks with bounded size and overlap", () => {
    const cleaned = {
      sourceUrl: "https://example.com/policies",
      pageTitle: "Policies",
      cleanedText: "## Reglas\n" + "A ".repeat(1200) + "\n## Condiciones\n" + "B ".repeat(1200)
    };

    const chunks = createChunks(cleaned, { chunkSize: 500, overlap: 100 });

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.content.length <= 700)).toBe(true);
    expect(chunks[0]?.sourceUrl).toBe(cleaned.sourceUrl);
    expect(chunks[0]?.pageTitle).toBe(cleaned.pageTitle);

    const first = chunks[0]?.content ?? "";
    const second = chunks[1]?.content ?? "";
    const expectedOverlap = first.slice(-100);
    expect(expectedOverlap.length).toBe(100);
    expect(second.includes(expectedOverlap)).toBe(true);
  });
});
