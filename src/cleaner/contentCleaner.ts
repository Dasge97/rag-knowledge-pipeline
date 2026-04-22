import * as cheerio from "cheerio";
import { CleanedPage, CrawledPage } from "../types/index.js";
import { normalizeWhitespace } from "../utils/fs.js";

const BLOCK_SELECTORS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "li",
  "section",
  "article",
  "main",
  "table"
].join(",");

function tableToText($table: cheerio.Cheerio<any>): string {
  const rows: string[] = [];
  $table.find("tr").each((_index, tr) => {
    const cells: string[] = [];
    cheerio
      .load(tr)("th, td")
      .each((_cellIndex, cell) => {
        const cellText = normalizeWhitespace(cheerio.load(cell).text());
        if (cellText.length > 0) {
          cells.push(cellText);
        }
      });
    if (cells.length > 0) {
      rows.push(cells.join(" | "));
    }
  });
  return rows.join("\n");
}

function shouldDropContainer(text: string): boolean {
  const words = text.split(/\s+/).length;
  const lower = text.toLowerCase();
  const noisePatterns = ["copyright", "all rights reserved", "cookies", "privacy policy"];
  return words < 5 && noisePatterns.some((pattern) => lower.includes(pattern));
}

export function cleanPage(page: CrawledPage): CleanedPage {
  const $ = cheerio.load(page.html);

  $("script, style, noscript, iframe, svg").remove();
  $("nav, header nav, .menu, .navbar, .breadcrumb, footer, .footer").remove();

  const sections: string[] = [];
  $(BLOCK_SELECTORS).each((_index, element) => {
    if (element.type !== "tag") {
      return;
    }
    const tag = element.tagName.toLowerCase();
    const $el = $(element);

    if ($el.parents("nav, footer, aside").length > 0) {
      return;
    }

    if (tag === "table") {
      const tableText = tableToText($el);
      if (tableText.length > 0) {
        sections.push(`TABLE:\n${tableText}`);
      }
      return;
    }

    const text = normalizeWhitespace($el.text());
    if (!text || shouldDropContainer(text)) {
      return;
    }

    if (/^h[1-6]$/.test(tag)) {
      sections.push(`\n## ${text}`);
      return;
    }

    if (tag === "li") {
      sections.push(`- ${text}`);
      return;
    }

    sections.push(text);
  });

  const cleanedText = normalizeWhitespace(sections.join("\n"));

  return {
    sourceUrl: page.url,
    pageTitle: page.title,
    cleanedText
  };
}
