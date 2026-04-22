export type JobState = "pending" | "running" | "done" | "error";

export interface CrawlRequest {
  baseUrl: string;
  maxDepth?: number;
  maxPages?: number;
}

export interface CrawledPage {
  url: string;
  title: string;
  status: number;
  depth: number;
  fetchedAt: string;
  html: string;
}

export interface CleanedPage {
  sourceUrl: string;
  pageTitle: string;
  cleanedText: string;
}

export interface ContentChunk {
  chunkId: string;
  sourceUrl: string;
  pageTitle: string;
  ordinal: number;
  content: string;
}

export interface JobMetadata {
  jobId: string;
  sourceUrl: string;
  pageTitle: string;
  chunkId: string;
  ordinal: number;
  createdAt: string;
  retries: number;
}

export interface JobStatus {
  state: JobState;
  updatedAt: string;
  message?: string;
  processorHandled?: boolean;
}

export interface ExtractedRule {
  condition: string;
  action: string;
  full_text: string;
}
