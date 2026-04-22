import fs from "node:fs/promises";
import path from "node:path";
import { pool } from "../src/db/pool.js";
import { logger } from "../src/utils/logger.js";

async function run(): Promise<void> {
  const migrationsDir = path.resolve(process.cwd(), "db", "migrations");
  const files = (await fs.readdir(migrationsDir))
    .filter((name) => name.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  for (const file of files) {
    const fullPath = path.join(migrationsDir, file);
    const sql = await fs.readFile(fullPath, "utf-8");
    logger.info({ file }, "Applying migration");
    await pool.query(sql);
  }

  logger.info("Migrations applied");
}

run()
  .catch((error) => {
    logger.error({ err: error }, "Migration failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
