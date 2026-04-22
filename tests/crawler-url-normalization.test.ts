import { describe, expect, it } from "vitest";
import { normalizeCandidateUrl } from "../src/crawler/crawlerService.js";

describe("crawler URL normalization", () => {
  const baseOrigin = "https://example.com";
  const current = "https://example.com/root/page";

  it("keeps valid internal links and strips hash", () => {
    const normalized = normalizeCandidateUrl("/terms#pricing", baseOrigin, current);
    expect(normalized).toBe("https://example.com/terms");
  });

  it("drops non-http and external links", () => {
    expect(normalizeCandidateUrl("mailto:a@example.com", baseOrigin, current)).toBeNull();
    expect(normalizeCandidateUrl("https://other.com/page", baseOrigin, current)).toBeNull();
  });
});
