import { env } from "../config/env.js";
import { cleanPage } from "../cleaner/contentCleaner.js";
import { createChunks } from "../chunker/chunkerService.js";
import { crawlWebsite } from "../crawler/crawlerService.js";
import { createJobsFromChunks } from "../jobs/jobBuilder.js";

interface StartCrawlInput {
  baseUrl: string;
  maxDepth?: number;
  maxPages?: number;
}

export async function runIngestion(input: StartCrawlInput): Promise<{
  crawledPages: number;
  totalChunks: number;
  createdJobs: number;
  createdJobIds: string[];
}> {
  const pages = await crawlWebsite({
    baseUrl: input.baseUrl,
    maxDepth: input.maxDepth ?? env.DEFAULT_MAX_DEPTH,
    maxPages: input.maxPages ?? env.DEFAULT_MAX_PAGES
  });

  const allChunks = pages
    .filter((page) => page.status > 0 && page.html.length > 0)
    .flatMap((page) => {
      const cleaned = cleanPage(page);
      if (!cleaned.cleanedText || cleaned.cleanedText.length < 30) {
        return [];
      }
      return createChunks(cleaned, { chunkSize: env.CHUNK_SIZE, overlap: env.CHUNK_OVERLAP });
    });

  const jobs = await createJobsFromChunks(allChunks);

  return {
    crawledPages: pages.length,
    totalChunks: allChunks.length,
    createdJobs: jobs.length,
    createdJobIds: jobs
  };
}
