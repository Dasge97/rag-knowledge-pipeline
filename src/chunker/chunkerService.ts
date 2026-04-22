import { v4 as uuidv4 } from "uuid";
import { ContentChunk, CleanedPage } from "../types/index.js";

interface ChunkOptions {
  chunkSize: number;
  overlap: number;
}

function splitBySections(text: string): string[] {
  const lines = text.split("\n");
  const sections: string[] = [];
  let current: string[] = [];

  for (const line of lines) {
    if (line.startsWith("## ") && current.length > 0) {
      sections.push(current.join("\n").trim());
      current = [line];
      continue;
    }
    current.push(line);
  }

  if (current.length > 0) {
    sections.push(current.join("\n").trim());
  }

  return sections.filter((section) => section.length > 0);
}

function splitSectionSmart(section: string, chunkSize: number): string[] {
  if (section.length <= chunkSize) {
    return [section];
  }

  const pieces: string[] = [];
  let cursor = 0;

  while (cursor < section.length) {
    let end = Math.min(cursor + chunkSize, section.length);
    if (end < section.length) {
      const softBreak = section.slice(cursor, end).match(/.*([\.!?]\s+|\n)/s);
      if (softBreak && softBreak[0].length > chunkSize * 0.6) {
        end = cursor + softBreak[0].length;
      }
    }
    pieces.push(section.slice(cursor, end).trim());
    cursor = end;
  }

  return pieces.filter((piece) => piece.length > 0);
}

export function createChunks(page: CleanedPage, options: ChunkOptions): ContentChunk[] {
  const sections = splitBySections(page.cleanedText);
  const chunks: ContentChunk[] = [];
  const pageChunkGroupId = uuidv4();
  let buffer = "";
  let ordinal = 0;

  const flushBuffer = (): void => {
    const trimmed = buffer.trim();
    if (!trimmed) {
      buffer = "";
      return;
    }
    chunks.push({
      chunkId: `${pageChunkGroupId}-${ordinal}`,
      sourceUrl: page.sourceUrl,
      pageTitle: page.pageTitle,
      ordinal,
      content: trimmed
    });
    ordinal += 1;

    if (options.overlap > 0 && trimmed.length > options.overlap) {
      buffer = trimmed.slice(trimmed.length - options.overlap);
    } else {
      buffer = "";
    }
  };

  for (const section of sections) {
    for (const segment of splitSectionSmart(section, options.chunkSize)) {
      const candidate = buffer.length > 0 ? `${buffer}\n\n${segment}` : segment;
      if (candidate.length > options.chunkSize && buffer.length > 0) {
        flushBuffer();
        buffer = segment;
        continue;
      }
      buffer = candidate;
      if (buffer.length >= options.chunkSize) {
        flushBuffer();
      }
    }
  }

  flushBuffer();
  return chunks;
}
