import fs from "node:fs/promises";
import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import { ContentChunk, JobMetadata, JobStatus } from "../types/index.js";
import { env } from "../config/env.js";
import { ensureDir, writeJsonFile } from "../utils/fs.js";
import { ensureJobDirectories, jobPath } from "./jobStore.js";

function renderPrompt(template: string, chunk: ContentChunk): string {
  return `${template.trim()}\n\nSOURCE_URL: ${chunk.sourceUrl}\nPAGE_TITLE: ${chunk.pageTitle}\nCHUNK_ID: ${chunk.chunkId}`;
}

export async function createJobsFromChunks(chunks: ContentChunk[]): Promise<string[]> {
  await ensureJobDirectories();
  const promptPath = path.resolve(process.cwd(), "prompts", "business-rules.prompt.txt");
  const refinerPromptPath = path.resolve(process.cwd(), "prompts", "business-rules-refiner.prompt.txt");
  const promptTemplate = await fs.readFile(promptPath, "utf-8");
  const refinerPromptTemplate = await fs.readFile(refinerPromptPath, "utf-8");
  const createdJobIds: string[] = [];

  for (const chunk of chunks) {
    const jobId = uuidv4();
    const folderPath = jobPath("pending", jobId);
    await ensureDir(folderPath);

    const metadata: JobMetadata = {
      jobId,
      sourceUrl: chunk.sourceUrl,
      pageTitle: chunk.pageTitle,
      chunkId: chunk.chunkId,
      ordinal: chunk.ordinal,
      createdAt: new Date().toISOString(),
      retries: 0
    };

    const status: JobStatus = {
      state: "pending",
      updatedAt: new Date().toISOString()
    };

    await writeJsonFile(path.join(folderPath, "metadata.json"), metadata);
    await fs.writeFile(path.join(folderPath, "input.txt"), chunk.content, "utf-8");
    await fs.writeFile(path.join(folderPath, "prompt.txt"), renderPrompt(promptTemplate, chunk), "utf-8");
    await fs.writeFile(path.join(folderPath, "refiner_prompt.txt"), refinerPromptTemplate, "utf-8");
    await writeJsonFile(path.join(folderPath, "status.json"), status);

    createdJobIds.push(jobId);
  }

  return createdJobIds;
}
