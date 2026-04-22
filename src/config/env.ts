import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  APP_PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  JOBS_BASE_PATH: z.string().default("./jobs"),
  DEFAULT_MAX_DEPTH: z.coerce.number().int().min(0).default(2),
  DEFAULT_MAX_PAGES: z.coerce.number().int().min(1).default(25),
  CHUNK_SIZE: z.coerce.number().int().min(500).default(2500),
  CHUNK_OVERLAP: z.coerce.number().int().min(0).default(250),
  WORKER_POLL_INTERVAL_MS: z.coerce.number().int().min(500).default(3000),
  WORKER_MAX_RETRIES: z.coerce.number().int().min(0).default(2),
  WORKER_TIMEOUT_MS: z.coerce.number().int().min(1000).default(120000),
  OPENCODE_CMD: z
    .string()
    .min(1)
    .default("opencode run --format default --dangerously-skip-permissions --file {{input}} -- $(cat {{prompt}})"),
  CRAWLER_NAV_TIMEOUT_MS: z.coerce.number().int().min(1000).default(25000),
  CRAWLER_WAIT_UNTIL: z
    .enum(["load", "domcontentloaded", "networkidle", "commit"])
    .default("networkidle"),
  SESSION_SECRET: z.string().min(8).default("change-me-in-production")
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment config: ${parsed.error.message}`);
}

const jobsBasePath = path.resolve(process.cwd(), parsed.data.JOBS_BASE_PATH);

export const env = {
  ...parsed.data,
  JOBS_BASE_PATH: jobsBasePath
};
