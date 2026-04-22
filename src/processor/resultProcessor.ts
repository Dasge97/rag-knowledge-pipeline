import fs from "node:fs/promises";
import path from "node:path";
import { insertBusinessRule } from "../db/businessRulesRepository.js";
import { jobPath, listJobsByState, readJobStatus, updateJobStatus } from "../jobs/jobStore.js";
import { extractedRuleSchema, extractedRulesArraySchema } from "./outputSchema.js";
import { readJsonFile, normalizeWhitespace } from "../utils/fs.js";
import { stableHash } from "../utils/hash.js";
import { JobMetadata, JobStatus } from "../types/index.js";
import { logger } from "../utils/logger.js";
import { refineExtractedRule } from "./ruleRefiner.js";

function normalizeRuleText(text: string): string {
  return normalizeWhitespace(text).toLowerCase();
}

const SEMANTIC_STOPWORDS = new Set([
  "si",
  "cuando",
  "donde",
  "de",
  "del",
  "la",
  "el",
  "los",
  "las",
  "en",
  "para",
  "con",
  "por",
  "debe",
  "deben",
  "existe",
  "hay",
  "usar",
  "uso"
]);

function semanticCanonical(input: string): string {
  const tokens = normalizeRuleText(input)
    .replace(/[^a-z0-9áéíóúñü\s]/gi, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !SEMANTIC_STOPWORDS.has(token));

  return [...new Set(tokens)].sort((a, b) => a.localeCompare(b)).join(" ");
}

function buildSemanticHash(parts: string[]): string {
  return stableHash(parts.map((part) => semanticCanonical(part)).join("|"));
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
      const rawValidation = extractedRulesArraySchema.safeParse(parsed);
      if (!rawValidation.success) {
        throw new Error(`Invalid raw output schema: ${rawValidation.error.message}`);
      }

      const localSeen = new Set<string>();
      for (const candidate of rawValidation.data) {
        const refined = refineExtractedRule(candidate, metadata);
        if (!refined) {
          continue;
        }

        const validatedItem = extractedRuleSchema.safeParse(refined);
        if (!validatedItem.success) {
          continue;
        }

        const rule = validatedItem.data;
        const normalizedCondition = normalizeWhitespace(rule.condition);
        const normalizedAction = normalizeWhitespace(rule.action);
        const normalizedFullText = normalizeWhitespace(rule.full_text);
        const normalizedIntent = normalizeWhitespace(rule.intent);
        const normalizedContext = normalizeWhitespace(rule.context);
        const normalizedReason = normalizeWhitespace(rule.reason);
        const normalizedApplicability = normalizeWhitespace(rule.applicability);
        const normalizedEvidence = normalizeWhitespace(rule.evidence_text);
        const normalizedKeywords = rule.keywords.map((item) => normalizeWhitespace(item)).filter((item) => item.length > 1);

        if (!normalizedCondition || !normalizedAction || !normalizedFullText) {
          continue;
        }

        if (normalizedKeywords.length < 2) {
          continue;
        }

        const hashSeed = [
          rule.source_url,
          normalizeRuleText(normalizedCondition),
          normalizeRuleText(normalizedAction),
          normalizeRuleText(normalizedFullText)
        ].join("|");
        const normalizedHash = stableHash(hashSeed);

        const semanticHash = buildSemanticHash([
          rule.rule_type,
          rule.scope,
          rule.product_name ?? "",
          rule.category ?? "",
          normalizedCondition,
          normalizedAction,
          normalizedIntent,
          normalizedReason
        ]);

        if (localSeen.has(normalizedHash)) {
          continue;
        }

        if (localSeen.has(semanticHash)) {
          continue;
        }

        localSeen.add(normalizedHash);
        localSeen.add(semanticHash);

        const inserted = await insertBusinessRule({
          sourceUrl: rule.source_url,
          pageTitle: metadata.pageTitle,
          chunkId: metadata.chunkId,
          sourceChunkId: metadata.chunkId,
          ruleType: rule.rule_type,
          scope: rule.scope,
          productName: rule.product_name,
          category: rule.category,
          condition: normalizedCondition,
          action: normalizedAction,
          intent: normalizedIntent,
          context: normalizedContext,
          reason: normalizedReason,
          keywords: normalizedKeywords,
          applicability: normalizedApplicability,
          fullText: normalizedFullText,
          evidenceText: normalizedEvidence,
          schemaVersion: rule.schema_version,
          confidence: rule.confidence,
          normalizedHash,
          semanticHash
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
