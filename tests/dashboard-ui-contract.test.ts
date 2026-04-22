import request from "supertest";
import { describe, expect, it, vi } from "vitest";

const verifyUserCredentialsMock = vi.fn(async () => ({ id: 1, username: "admin", role: "admin" }));

vi.mock("../src/db/usersRepository.js", () => ({
  verifyUserCredentials: verifyUserCredentialsMock
}));

describe("dashboard UI contract", () => {
  it("renders monitoring and action hooks in panel HTML", async () => {
    const { createApp } = await import("../src/app.js");
    const app = createApp();

    const loginResponse = await request(app)
      .post("/login")
      .type("form")
      .send({ username: "admin", password: "admin1234" });

    const cookie = loginResponse.headers["set-cookie"]?.[0];
    const panelResponse = await request(app).get("/panel").set("Cookie", cookie as string);

    expect(panelResponse.status).toBe(200);
    expect(panelResponse.text).toContain("id=\"statusCards\"");
    expect(panelResponse.text).toContain("id=\"runningJobs\"");
    expect(panelResponse.text).toContain("id=\"rulesTable\"");
    expect(panelResponse.text).toContain("/jobs");
    expect(panelResponse.text).toContain("/rules");
    expect(panelResponse.text).toContain("/crawl");
    expect(panelResponse.text).toContain("/workers/run-once");
    expect(panelResponse.text).toContain("/processor/run-once");
    expect(panelResponse.text).toContain("setInterval(refreshPanel, 5000)");
  });
});
