import express from "express";
import path from "node:path";
import { crawlRequestSchema } from "./schemas.js";
import { runIngestion } from "../services/ingestionService.js";
import { listJobsByState, findJobDirectory, readJobStatus } from "../jobs/jobStore.js";
import { runWorkerOnce } from "../workers/workerService.js";
import { processDoneJobsOnce } from "../processor/resultProcessor.js";
import { listBusinessRules } from "../db/businessRulesRepository.js";
import { readJsonFile } from "../utils/fs.js";
import { JobMetadata } from "../types/index.js";
import { requireApiAuth } from "../auth/session.js";
import { getPipelineSnapshot, triggerPipelineRunAll } from "../services/pipelineOrchestrator.js";

export const router = express.Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", ts: new Date().toISOString() });
});

router.use(requireApiAuth);
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post("/crawl", async (req, res, next) => {
  try {
    const payload = crawlRequestSchema.parse(req.body);
    const result = await runIngestion(payload);
    res.status(202).json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/jobs", async (_req, res, next) => {
  try {
    const [pending, running, done, error] = await Promise.all([
      listJobsByState("pending"),
      listJobsByState("running"),
      listJobsByState("done"),
      listJobsByState("error")
    ]);

    res.json({
      pending,
      running,
      done,
      error
    });
  } catch (err) {
    next(err);
  }
});

router.get("/jobs/:id", async (req, res, next) => {
  try {
    const found = await findJobDirectory(req.params.id);
    if (!found) {
      res.status(404).json({ message: "Job not found" });
      return;
    }

    const metadata = await readJsonFile<JobMetadata>(path.join(found.fullPath, "metadata.json"));
    const status = await readJobStatus(found.fullPath);
    res.json({ state: found.state, metadata, status });
  } catch (error) {
    next(error);
  }
});

router.post("/workers/run-once", async (_req, res, next) => {
  try {
    const result = await runWorkerOnce();
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/processor/run-once", async (_req, res, next) => {
  try {
    const result = await processDoneJobsOnce();
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/pipeline/run-all", async (_req, res, next) => {
  try {
    const result = triggerPipelineRunAll();
    res.status(result.started ? 202 : 200).json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/pipeline/status", (_req, res) => {
  res.json(getPipelineSnapshot());
});

router.get("/rules", async (_req, res, next) => {
  try {
    const rows = await listBusinessRules();
    res.json(rows);
  } catch (error) {
    next(error);
  }
});
