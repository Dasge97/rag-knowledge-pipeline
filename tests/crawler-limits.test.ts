import { describe, expect, it, vi } from "vitest";

const graph: Record<string, { title: string; links: string[] }> = {
  "https://example.com/": {
    title: "Home",
    links: ["/a", "/b", "https://other.com/ext"]
  },
  "https://example.com/a": {
    title: "A",
    links: ["/a/1"]
  },
  "https://example.com/b": {
    title: "B",
    links: ["/b/1"]
  },
  "https://example.com/a/1": {
    title: "A1",
    links: []
  },
  "https://example.com/b/1": {
    title: "B1",
    links: []
  }
};

vi.mock("playwright", () => {
  let currentUrl = "";
  return {
    chromium: {
      launch: vi.fn(async () => ({
        newContext: vi.fn(async () => ({
          newPage: vi.fn(async () => ({
            goto: vi.fn(async (url: string) => {
              currentUrl = url;
              return { status: () => 200 };
            }),
            title: vi.fn(async () => graph[currentUrl]?.title ?? "Unknown"),
            content: vi.fn(async () => `<html><body>${graph[currentUrl]?.title ?? "Unknown"}</body></html>`),
            $$eval: vi.fn(async () => graph[currentUrl]?.links ?? [])
          })),
          close: vi.fn(async () => undefined)
        })),
        close: vi.fn(async () => undefined)
      }))
    }
  };
});

describe("crawlWebsite limits", () => {
  it("respects maxDepth", async () => {
    const { crawlWebsite } = await import("../src/crawler/crawlerService.js");
    const result = await crawlWebsite({
      baseUrl: "https://example.com/",
      maxDepth: 1,
      maxPages: 10
    });

    expect(result.length).toBe(3);
    expect(result.some((p) => p.url.includes("/a/1"))).toBe(false);
    expect(result.some((p) => p.url.includes("/b/1"))).toBe(false);
  });

  it("respects maxPages", async () => {
    const { crawlWebsite } = await import("../src/crawler/crawlerService.js");
    const result = await crawlWebsite({
      baseUrl: "https://example.com/",
      maxDepth: 3,
      maxPages: 2
    });

    expect(result.length).toBe(2);
    expect(result.every((p) => p.url.startsWith("https://example.com"))).toBe(true);
  });
});
