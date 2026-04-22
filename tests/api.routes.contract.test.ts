import request from "supertest";
import { describe, expect, it, vi } from "vitest";

const runIngestionMock = vi.fn(async () => ({ crawledPages: 2, totalChunks: 3, createdJobs: 3 }));
const listJobsByStateMock = vi.fn(async (state: string) => {
  if (state === "pending") return ["j1"];
  if (state === "running") return ["j2"];
  if (state === "done") return ["j3"];
  return ["j4"];
});
const findJobDirectoryMock = vi.fn(async () => ({ state: "done", fullPath: "/tmp/mock-job" }));
const readJobStatusMock = vi.fn(async () => ({ state: "done", updatedAt: new Date().toISOString() }));
const runWorkerOnceMock = vi.fn(async () => ({ handled: 1, failed: 0 }));
const processDoneJobsOnceMock = vi.fn(async () => ({ processedJobs: 1, insertedRules: 2 }));
const listBusinessRulesMock = vi.fn(async () => [{ id: 1, condition: "c", action: "a", full_text: "f" }]);
const verifyUserCredentialsMock = vi.fn(async () => ({ id: 1, username: "admin", role: "admin" }));
const readJsonFileMock = vi.fn(async () => ({
  jobId: "j3",
  sourceUrl: "https://example.com/rules",
  pageTitle: "Rules",
  chunkId: "chunk-1",
  ordinal: 0,
  createdAt: new Date().toISOString(),
  retries: 0
}));

vi.mock("../src/services/ingestionService.js", () => ({
  runIngestion: runIngestionMock
}));

vi.mock("../src/jobs/jobStore.js", async () => {
  const actual = await vi.importActual<object>("../src/jobs/jobStore.js");
  return {
    ...actual,
    listJobsByState: listJobsByStateMock,
    findJobDirectory: findJobDirectoryMock,
    readJobStatus: readJobStatusMock
  };
});

vi.mock("../src/utils/fs.js", async () => {
  const actual = await vi.importActual<object>("../src/utils/fs.js");
  return {
    ...actual,
    readJsonFile: readJsonFileMock
  };
});

vi.mock("../src/workers/workerService.js", () => ({
  runWorkerOnce: runWorkerOnceMock
}));

vi.mock("../src/processor/resultProcessor.js", () => ({
  processDoneJobsOnce: processDoneJobsOnceMock
}));

vi.mock("../src/db/businessRulesRepository.js", () => ({
  listBusinessRules: listBusinessRulesMock
}));

vi.mock("../src/db/usersRepository.js", () => ({
  verifyUserCredentials: verifyUserCredentialsMock
}));

async function createAuthenticatedAgent() {
  const { createApp } = await import("../src/app.js");
  const app = createApp();
  const agent = request.agent(app);

  const loginResponse = await agent
    .post("/login")
    .type("form")
    .send({ username: "admin", password: "admin1234" });

  expect(loginResponse.status).toBe(302);
  return agent;
}

describe("API route contracts", () => {
  it("blocks unauthenticated access to operational endpoints", async () => {
    const { createApp } = await import("../src/app.js");
    const app = createApp();

    const response = await request(app).get("/jobs");
    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Unauthorized");
  });

  it("POST /crawl returns ingestion summary", async () => {
    const agent = await createAuthenticatedAgent();
    const response = await agent
      .post("/crawl")
      .send({ baseUrl: "https://example.com", maxDepth: 2, maxPages: 10 });

    expect(response.status).toBe(202);
    expect(response.body.createdJobs).toBe(3);
  });

  it("GET /jobs returns states map", async () => {
    const agent = await createAuthenticatedAgent();
    const response = await agent.get("/jobs");

    expect(response.status).toBe(200);
    expect(response.body.pending).toEqual(["j1"]);
    expect(response.body.running).toEqual(["j2"]);
    expect(response.body.done).toEqual(["j3"]);
    expect(response.body.error).toEqual(["j4"]);
  });

  it("POST /workers/run-once returns worker summary", async () => {
    const agent = await createAuthenticatedAgent();
    const response = await agent.post("/workers/run-once");

    expect(response.status).toBe(200);
    expect(response.body.handled).toBe(1);
    expect(response.body.failed).toBe(0);
  });

  it("GET /jobs/:id returns job detail", async () => {
    const agent = await createAuthenticatedAgent();
    const response = await agent.get("/jobs/j3");

    expect(response.status).toBe(200);
    expect(response.body.state).toBe("done");
    expect(response.body.metadata.chunkId).toBe("chunk-1");
  });

  it("POST /processor/run-once returns processor summary", async () => {
    const agent = await createAuthenticatedAgent();
    const response = await agent.post("/processor/run-once");

    expect(response.status).toBe(200);
    expect(response.body.processedJobs).toBe(1);
    expect(response.body.insertedRules).toBe(2);
  });

  it("GET /rules returns persisted rules", async () => {
    const agent = await createAuthenticatedAgent();
    const response = await agent.get("/rules");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].id).toBe(1);
  });
});
