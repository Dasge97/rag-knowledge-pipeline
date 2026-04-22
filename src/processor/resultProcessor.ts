import fs from "node:fs/promises";
import path from "node:path";
import { insertBusinessRule } from "../db/businessRulesRepository.js";
import { jobPath, listJobsByState, readJobStatus, updateJobStatus } from "../jobs/jobStore.js";
import { extractedRuleSchema } from "./outputSchema.js";
import { readJsonFile, normalizeWhitespace } from "../utils/fs.js";
import { stableHash } from "../utils/hash.js";
import { JobMetadata, JobStatus } from "../types/index.js";
import { logger } from "../utils/logger.js";

function normalizeRuleText(text: string): string {
  return normalizeWhitespace(text).toLowerCase();
}

function stripAnsi(input: string): string {
  return input.replace(/\u001b\[[0-9;]*m/g, "");
}

function parseOutputPayload(rawOutput: string): unknown {
  const cleaned = stripAnsi(rawOutput).trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("[");
    const end = cleaned.lastIndexOf("]");
    if (start >= 0 && end > start) {
      const extracted = cleaned.slice(start, end + 1);
      return JSON.parse(extracted);
    }
    throw new Error("Could not parse extraction output as JSON array");
  }
}

export async function processDoneJobsOnce(): Promise<{ processedJobs: number; insertedRules: number }> {
  const doneJobs = await listJobsByState("done");
  let processedJobs = 0;
  let insertedRules = 0;

  for (const jobId of doneJobs) {
    const doneDir = jobPath("done", jobId);
    const status = await readJobStatus(doneDir);
    if (status.processorHandled) {
      continue;
    }

    try {
      const metadata = await readJsonFile<JobMetadata>(path.join(doneDir, "metadata.json"));
      const rawOutput = await fs.readFile(path.join(doneDir, "output.json"), "utf-8");
      const parsed = parseOutputPayload(rawOutput);
      if (!Array.isArray(parsed)) {
        throw new Error("Invalid output schema: output must be an array");
      }

      const localSeen = new Set<string>();
      for (const candidate of parsed) {
        const validatedItem = extractedRuleSchema.safeParse(candidate);
        if (!validatedItem.success) {
          continue;
        }

        const rule = validatedItem.data;
        const normalizedCondition = normalizeWhitespace(rule.condition);
        const normalizedAction = normalizeWhitespace(rule.action);
        const normalizedFullText = normalizeWhitespace(rule.full_text);
        if (!normalizedCondition || !normalizedAction || !normalizedFullText) {
          continue;
        }

        const hashSeed = [
          metadata.sourceUrl,
          normalizeRuleText(normalizedCondition),
          normalizeRuleText(normalizedAction),
          normalizeRuleText(normalizedFullText)
        ].join("|");
        const normalizedHash = stableHash(hashSeed);
        if (localSeen.has(normalizedHash)) {
          continue;
        }
        localSeen.add(normalizedHash);

        const inserted = await insertBusinessRule({
          sourceUrl: metadata.sourceUrl,
          pageTitle: metadata.pageTitle,
          chunkId: metadata.chunkId,
          condition: normalizedCondition,
          action: normalizedAction,
          fullText: normalizedFullText,
          normalizedHash
        });

        if (inserted) {
          insertedRules += 1;
        }
      }

      const newStatus: JobStatus = {
        ...status,
        state: "done",
        updatedAt: new Date().toISOString(),
        processorHandled: true
      };
      await updateJobStatus(doneDir, newStatus);
      processedJobs += 1;
    } catch (error) {
      logger.error({ err: error, jobId }, "Failed processing output for job");
    }
  }

  return { processedJobs, insertedRules };
}
