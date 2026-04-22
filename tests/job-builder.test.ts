import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createJobsFromChunks } from "../src/jobs/jobBuilder.js";
import { env } from "../src/config/env.js";

describe("job builder", () => {
  it("creates job folders with required files", async () => {
    const chunks = [
      {
        chunkId: "chunk-1",
        sourceUrl: "https://example.com/rules",
        pageTitle: "Rules",
        ordinal: 0,
        content: "Si el pedido supera 500 EUR, aplicar validacion manual."
      }
    ];

    const jobIds = await createJobsFromChunks(chunks);
    expect(jobIds.length).toBe(1);

    const jobDir = path.join(env.JOBS_BASE_PATH, "pending", jobIds[0] as string);
    const files = await fs.readdir(jobDir);
    expect(files).toEqual(expect.arrayContaining(["input.txt", "metadata.json", "prompt.txt", "status.json"]));
  });
});
