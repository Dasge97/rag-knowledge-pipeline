import fs from "node:fs/promises";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "../src/config/env.js";
import { createJobsFromChunks } from "../src/jobs/jobBuilder.js";
import { ensureJobDirectories } from "../src/jobs/jobStore.js";

vi.mock("../src/workers/openCodeRunner.js", () => ({
  runOpenCodeCommand: vi.fn(async () => ({
    stdout: JSON.stringify([
      {
        condition: "Si la factura vence",
        action: "bloquear nuevos pedidos",
        full_text: "Si la factura vence, bloquear nuevos pedidos"
      }
    ]),
    stderr: "",
    exitCode: 0
  }))
}));

async function cleanQueue(): Promise<void> {
  const states = ["pending", "running", "done", "error"] as const;
  for (const state of states) {
    const statePath = path.join(env.JOBS_BASE_PATH, state);
    const dirs = await fs.readdir(statePath).catch(() => []);
    await Promise.all(
      dirs
        .filter((name) => name !== ".gitkeep")
        .map((name) => fs.rm(path.join(statePath, name), { recursive: true, force: true }))
    );
  }
}

describe("worker service", () => {
  beforeEach(async () => {
    await ensureJobDirectories();
    await cleanQueue();
  });

  it("moves pending job to done and writes output.json", async () => {
    const { runWorkerOnce } = await import("../src/workers/workerService.js");

    const [jobId] = await createJobsFromChunks([
      {
        chunkId: "c1",
        sourceUrl: "https://example.com",
        pageTitle: "Rules",
        ordinal: 0,
        content: "Si la factura vence, bloquear pedidos."
      }
    ]);

    const result = await runWorkerOnce();
    expect(result.handled).toBe(1);

    const outputPath = path.join(env.JOBS_BASE_PATH, "done", jobId as string, "output.json");
    const outputRaw = await fs.readFile(outputPath, "utf-8");
    expect(outputRaw).toContain("condition");
  });
});
