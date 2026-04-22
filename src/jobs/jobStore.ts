import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { JobState, JobStatus } from "../types/index.js";
import { ensureDir, listDirectories, readJsonFile, statePath, writeJsonFile } from "../utils/fs.js";

export function jobPath(state: JobState, jobId: string): string {
  return path.join(statePath(env.JOBS_BASE_PATH, state), jobId);
}

export async function ensureJobDirectories(): Promise<void> {
  await Promise.all([
    ensureDir(statePath(env.JOBS_BASE_PATH, "pending")),
    ensureDir(statePath(env.JOBS_BASE_PATH, "running")),
    ensureDir(statePath(env.JOBS_BASE_PATH, "done")),
    ensureDir(statePath(env.JOBS_BASE_PATH, "error"))
  ]);
}

export async function listJobsByState(state: JobState): Promise<string[]> {
  const directories = await listDirectories(statePath(env.JOBS_BASE_PATH, state));
  if (state !== "running") {
    return directories;
  }

  const validRunning: string[] = [];
  for (const jobId of directories) {
    try {
      const status = await readJobStatus(jobPath("running", jobId));
      if (status.state === "running") {
        validRunning.push(jobId);
      }
    } catch {
      continue;
    }
  }

  return validRunning;
}

export async function moveJob(jobId: string, from: JobState, to: JobState): Promise<void> {
  const source = jobPath(from, jobId);
  const target = jobPath(to, jobId);
  await fs.rename(source, target);
}

export async function updateJobStatus(jobDirPath: string, status: JobStatus): Promise<void> {
  await writeJsonFile(path.join(jobDirPath, "status.json"), status);
}

export async function readJobStatus(jobDirPath: string): Promise<JobStatus> {
  return readJsonFile<JobStatus>(path.join(jobDirPath, "status.json"));
}

export async function findJobDirectory(jobId: string): Promise<{ state: JobState; fullPath: string } | null> {
  const states: JobState[] = ["pending", "running", "done", "error"];
  for (const state of states) {
    const fullPath = jobPath(state, jobId);
    try {
      const stats = await fs.stat(fullPath);
      if (stats.isDirectory()) {
        return { state, fullPath };
      }
    } catch {
      continue;
    }
  }
  return null;
}
