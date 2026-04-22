import { processDoneJobsOnce } from "../processor/resultProcessor.js";
import { listJobsByState } from "../jobs/jobStore.js";
import { runWorkerOnce } from "../workers/workerService.js";
import { logger } from "../utils/logger.js";

interface PipelineRunSnapshot {
  active: boolean;
  startedAt: string | null;
  finishedAt: string | null;
  worker: {
    passes: number;
    handled: number;
    failed: number;
    pendingAfter: number;
  };
  processor: {
    processedJobs: number;
    insertedRules: number;
  };
  message?: string;
}

let snapshot: PipelineRunSnapshot = {
  active: false,
  startedAt: null,
  finishedAt: null,
  worker: {
    passes: 0,
    handled: 0,
    failed: 0,
    pendingAfter: 0
  },
  processor: {
    processedJobs: 0,
    insertedRules: 0
  }
};

export function getPipelineSnapshot(): PipelineRunSnapshot {
  return snapshot;
}

export function triggerPipelineRunAll(): { started: boolean; snapshot: PipelineRunSnapshot } {
  if (snapshot.active) {
    return { started: false, snapshot };
  }

  snapshot = {
    active: true,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    worker: {
      passes: 0,
      handled: 0,
      failed: 0,
      pendingAfter: 0
    },
    processor: {
      processedJobs: 0,
      insertedRules: 0
    },
    message: "Pipeline run-all started"
  };

  void runInBackground();
  return { started: true, snapshot };
}

async function runInBackground(): Promise<void> {
  const maxPasses = 1000;
  const processorEveryPasses = 10;

  const runProcessorSweep = async (): Promise<void> => {
    const result = await processDoneJobsOnce();
    snapshot.processor.processedJobs += result.processedJobs;
    snapshot.processor.insertedRules += result.insertedRules;
  };

  try {
    while (snapshot.worker.passes < maxPasses) {
      const pending = await listJobsByState("pending");
      if (pending.length === 0) {
        break;
      }

      const workerResult = await runWorkerOnce();
      snapshot.worker.handled += workerResult.handled;
      snapshot.worker.failed += workerResult.failed;
      snapshot.worker.passes += 1;

      if (snapshot.worker.passes % processorEveryPasses === 0) {
        await runProcessorSweep();
      }

      if (workerResult.handled === 0 && workerResult.failed === 0) {
        break;
      }
    }

    await runProcessorSweep();
    const pendingAfter = await listJobsByState("pending");

    snapshot = {
      ...snapshot,
      active: false,
      finishedAt: new Date().toISOString(),
      worker: {
        ...snapshot.worker,
        pendingAfter: pendingAfter.length
      },
      message: "Pipeline run-all completed"
    };
  } catch (error) {
    logger.error({ err: error }, "Pipeline run-all failed");
    snapshot = {
      ...snapshot,
      active: false,
      finishedAt: new Date().toISOString(),
      message: error instanceof Error ? error.message : "Pipeline run-all failed"
    };
  }
}
