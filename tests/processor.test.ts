import fs from "node:fs/promises";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "../src/config/env.js";
import { ensureJobDirectories } from "../src/jobs/jobStore.js";

const insertBusinessRuleMock = vi.fn(async () => true);

vi.mock("../src/db/businessRulesRepository.js", () => ({
  insertBusinessRule: insertBusinessRuleMock
}));

async function cleanDoneQueue(): Promise<void> {
  const donePath = path.join(env.JOBS_BASE_PATH, "done");
  const dirs = await fs.readdir(donePath).catch(() => []);
  await Promise.all(
    dirs
      .filter((name) => name !== ".gitkeep")
      .map((name) => fs.rm(path.join(donePath, name), { recursive: true, force: true }))
  );
}

describe("result processor", () => {
  beforeEach(async () => {
    await ensureJobDirectories();
    await cleanDoneQueue();
    insertBusinessRuleMock.mockClear();
  });

  it("processes valid output and marks status as handled", async () => {
    const { processDoneJobsOnce } = await import("../src/processor/resultProcessor.js");

    const jobId = "processor-test-job";
    const jobDir = path.join(env.JOBS_BASE_PATH, "done", jobId);
    await fs.mkdir(jobDir, { recursive: true });

    await fs.writeFile(
      path.join(jobDir, "metadata.json"),
      JSON.stringify(
        {
          jobId,
          sourceUrl: "https://example.com/rules",
          pageTitle: "Rules",
          chunkId: "chunk-x",
          ordinal: 0,
          createdAt: new Date().toISOString(),
          retries: 0
        },
        null,
        2
      )
    );

    await fs.writeFile(
      path.join(jobDir, "status.json"),
      JSON.stringify({ state: "done", updatedAt: new Date().toISOString(), processorHandled: false }, null, 2)
    );

    await fs.writeFile(
      path.join(jobDir, "output.json"),
      JSON.stringify([
        {
          condition: "Si hay impago",
          action: "suspender servicio",
          full_text: "Si hay impago, suspender servicio"
        }
      ])
    );

    const result = await processDoneJobsOnce();
    expect(result.processedJobs).toBe(1);
    expect(result.insertedRules).toBe(1);

    const status = JSON.parse(await fs.readFile(path.join(jobDir, "status.json"), "utf-8"));
    expect(status.processorHandled).toBe(true);
    expect(insertBusinessRuleMock).toHaveBeenCalledTimes(1);
  });

  it("drops invalid rows and deduplicates valid rows in mixed output", async () => {
    const { processDoneJobsOnce } = await import("../src/processor/resultProcessor.js");

    const jobId = "processor-mixed-job";
    const jobDir = path.join(env.JOBS_BASE_PATH, "done", jobId);
    await fs.mkdir(jobDir, { recursive: true });

    await fs.writeFile(
      path.join(jobDir, "metadata.json"),
      JSON.stringify(
        {
          jobId,
          sourceUrl: "https://example.com/rules",
          pageTitle: "Rules",
          chunkId: "chunk-y",
          ordinal: 1,
          createdAt: new Date().toISOString(),
          retries: 0
        },
        null,
        2
      )
    );

    await fs.writeFile(
      path.join(jobDir, "status.json"),
      JSON.stringify({ state: "done", updatedAt: new Date().toISOString(), processorHandled: false }, null, 2)
    );

    await fs.writeFile(
      path.join(jobDir, "output.json"),
      JSON.stringify([
        {
          condition: "Cuando existe impago",
          action: "suspender servicio",
          full_text: "Cuando existe impago, se suspende el servicio"
        },
        {
          condition: "Si hay impago",
          action: "suspender servicio",
          full_text: "Si hay impago, suspender servicio"
        },
        {
          condition: "",
          action: "fila invalida",
          full_text: ""
        }
      ])
    );

    const result = await processDoneJobsOnce();
    expect(result.processedJobs).toBe(1);
    expect(result.insertedRules).toBe(1);
    expect(insertBusinessRuleMock).toHaveBeenCalledTimes(1);
  });
});
