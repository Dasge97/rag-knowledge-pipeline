import { chromium } from "playwright";
import { CrawledPage } from "../types/index.js";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

interface CrawlOptions {
  baseUrl: string;
  maxDepth: number;
  maxPages: number;
}

interface QueueItem {
  url: string;
  depth: number;
}

export function normalizeCandidateUrl(rawHref: string, baseOrigin: string, currentUrl: string): string | null {
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:")) {
    return null;
  }

  try {
    const parsed = new URL(trimmed, currentUrl);
    if (!(parsed.protocol === "http:" || parsed.protocol === "https:")) {
      return null;
    }
    if (parsed.origin !== baseOrigin) {
      return null;
    }
    parsed.hash = "";
    if (parsed.pathname.endsWith("/")) {
      parsed.pathname = parsed.pathname.slice(0, -1) || "/";
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function crawlWebsite(options: CrawlOptions): Promise<CrawledPage[]> {
  const start = new URL(options.baseUrl);
  start.hash = "";
  const baseOrigin = start.origin;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const queue: QueueItem[] = [{ url: start.toString(), depth: 0 }];
  const seen = new Set<string>();
  const crawled: CrawledPage[] = [];

  while (queue.length > 0 && crawled.length < options.maxPages) {
    const item = queue.shift();
    if (!item) {
      continue;
    }
    if (seen.has(item.url)) {
      continue;
    }
    seen.add(item.url);

    try {
      const response = await page.goto(item.url, {
        waitUntil: env.CRAWLER_WAIT_UNTIL,
        timeout: env.CRAWLER_NAV_TIMEOUT_MS
      });

      const status = response?.status() ?? 0;
      const title = await page.title();
      const html = await page.content();

      crawled.push({
        url: item.url,
        title: title || item.url,
        status,
        depth: item.depth,
        fetchedAt: new Date().toISOString(),
        html
      });

      if (item.depth < options.maxDepth) {
        const links = await page.$$eval("a[href]", (anchors) =>
          anchors
            .map((anchor) => anchor.getAttribute("href"))
            .filter((href): href is string => typeof href === "string" && href.length > 0)
        );

        for (const href of links) {
          const nextUrl = normalizeCandidateUrl(href, baseOrigin, item.url);
          if (!nextUrl || seen.has(nextUrl)) {
            continue;
          }
          queue.push({ url: nextUrl, depth: item.depth + 1 });
        }
      }
    } catch (error) {
      logger.warn({ err: error, url: item.url }, "Crawl failed for URL");
      crawled.push({
        url: item.url,
        title: item.url,
        status: 0,
        depth: item.depth,
        fetchedAt: new Date().toISOString(),
        html: ""
      });
    }
  }

  await context.close();
  await browser.close();
  return crawled;
}
