import { logger } from "../utils/logger.js";
import { processDoneJobsOnce } from "./resultProcessor.js";

processDoneJobsOnce()
  .then((result) => {
    logger.info(result, "Processor pass completed");
  })
  .catch((error) => {
    logger.error({ err: error }, "Processor pass failed");
    process.exitCode = 1;
  });
