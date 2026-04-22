import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import { JobMetadata, JobStatus } from "../types/index.js";
import { readJsonFile, writeJsonFile } from "../utils/fs.js";
import { ensureJobDirectories, jobPath, listJobsByState, moveJob, updateJobStatus } from "../jobs/jobStore.js";
import { runOpenCodeCommand } from "./openCodeRunner.js";

async function markRunning(jobDir: string): Promise<void> {
  const status: JobStatus = {
    state: "running",
    updatedAt: new Date().toISOString()
  };
  await updateJobStatus(jobDir, status);
}

async function markError(jobDir: string, message: string): Promise<void> {
  const status: JobStatus = {
    state: "error",
    updatedAt: new Date().toISOString(),
    message
  };
  await updateJobStatus(jobDir, status);
}

async function markDone(jobDir: string): Promise<void> {
  const status: JobStatus = {
    state: "done",
    updatedAt: new Date().toISOString(),
    processorHandled: false
  };
  await updateJobStatus(jobDir, status);
}

export async function runWorkerOnce(): Promise<{ handled: number; failed: number }> {
  await ensureJobDirectories();
  const pendingJobs = await listJobsByState("pending");
  if (pendingJobs.length === 0) {
    return { handled: 0, failed: 0 };
  }

  const jobId = pendingJobs[0];
  if (!jobId) {
    return { handled: 0, failed: 0 };
  }
  let handled = 0;
  let failed = 0;

  try {
    await moveJob(jobId, "pending", "running");
  } catch (error) {
    logger.warn({ err: error, jobId }, "Could not move job to running");
    return { handled, failed: failed + 1 };
  }

  const runningDir = jobPath("running", jobId);

  try {
    await markRunning(runningDir);

    const metadata = await readJsonFile<JobMetadata>(path.join(runningDir, "metadata.json"));
    const promptPath = path.join(runningDir, "prompt.txt");
    const inputPath = path.join(runningDir, "input.txt");
    const outputPath = path.join(runningDir, "output.json");

    const execution = await runOpenCodeCommand(
      env.OPENCODE_CMD,
      { prompt: promptPath, input: inputPath, output: outputPath },
      env.WORKER_TIMEOUT_MS
    );

    if (execution.exitCode !== 0) {
      throw new Error(`OpenCode exited with code ${execution.exitCode}. stderr=${execution.stderr}`);
    }

    try {
      await fs.access(outputPath);
    } catch {
      if (execution.stdout.trim().length === 0) {
        throw new Error("OpenCode did not produce output.json and stdout is empty");
      }
      await fs.writeFile(outputPath, execution.stdout.trim(), "utf-8");
    }

    await markDone(runningDir);
    await moveJob(jobId, "running", "done");

    logger.info({ jobId, chunkId: metadata.chunkId }, "Job finished");
    handled += 1;
  } catch (error) {
    try {
      const metadataPath = path.join(runningDir, "metadata.json");
      const metadata = await readJsonFile<JobMetadata>(metadataPath);
      metadata.retries += 1;
      await writeJsonFile(metadataPath, metadata);

      await markError(runningDir, error instanceof Error ? error.message : "Unknown worker error");

      if (metadata.retries <= env.WORKER_MAX_RETRIES) {
        await moveJob(jobId, "running", "pending");
      } else {
        await moveJob(jobId, "running", "error");
      }
    } catch (nestedError) {
      logger.error({ err: nestedError, jobId }, "Failed to move failed job");
    }
    failed += 1;
    logger.error({ err: error, jobId }, "Worker failed processing job");
  }

  return { handled, failed };
}
