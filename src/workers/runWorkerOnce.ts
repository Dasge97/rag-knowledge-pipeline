import { runWorkerOnce } from "./workerService.js";
import { logger } from "../utils/logger.js";

runWorkerOnce()
  .then((result) => {
    logger.info(result, "Worker pass completed");
  })
  .catch((error) => {
    logger.error({ err: error }, "Worker pass failed");
    process.exitCode = 1;
  });
