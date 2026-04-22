import express from "express";
import { createRequire } from "node:module";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";
import { ensureJobDirectories } from "./jobs/jobStore.js";
import { createApp } from "./app.js";
import { hasDefaultAdminPassword } from "./db/usersRepository.js";

async function main(): Promise<void> {
  await ensureJobDirectories();
  const require = createRequire(import.meta.url);
  const pinoHttp = require("pino-http") as (opts: { logger: typeof logger }) => express.RequestHandler;

  const app = createApp(pinoHttp({ logger }));

  try {
    const defaultAdminActive = await hasDefaultAdminPassword();
    if (defaultAdminActive) {
      logger.warn("Default admin password is still active. Change it immediately.");
    }
  } catch (error) {
    logger.warn({ err: error }, "Could not check default admin password status");
  }

  app.listen(env.APP_PORT, () => {
    logger.info({ port: env.APP_PORT }, "API server started");
  });
}

main().catch((error) => {
  logger.error({ err: error }, "Application startup failed");
  process.exit(1);
});
