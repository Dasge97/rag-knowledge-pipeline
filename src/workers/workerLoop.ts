import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import { runWorkerOnce } from "./workerService.js";

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  logger.info("Worker loop started");
  while (true) {
    try {
      await runWorkerOnce();
    } catch (error) {
      logger.error({ err: error }, "Worker loop iteration failed");
    }
    await sleep(env.WORKER_POLL_INTERVAL_MS);
  }
}

main().catch((error) => {
  logger.error({ err: error }, "Worker loop crashed");
  process.exit(1);
});
