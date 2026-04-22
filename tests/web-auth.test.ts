import request from "supertest";
import { describe, expect, it, vi } from "vitest";

const verifyUserCredentialsMock = vi.fn(async () => null);

vi.mock("../src/db/usersRepository.js", () => ({
  verifyUserCredentials: verifyUserCredentialsMock
}));

describe("web auth", () => {
  it("redirects unauthenticated users from /panel to /login", async () => {
    const { createApp } = await import("../src/app.js");
    const app = createApp();

    const response = await request(app).get("/panel");
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/login");
  });

  it("allows login and access to panel", async () => {
    verifyUserCredentialsMock.mockResolvedValueOnce({
      id: 1,
      username: "admin",
      role: "admin"
    });

    const { createApp } = await import("../src/app.js");
    const app = createApp();

    const loginResponse = await request(app)
      .post("/login")
      .type("form")
      .send({ username: "admin", password: "admin1234" });

    expect(loginResponse.status).toBe(302);
    expect(loginResponse.headers.location).toBe("/panel");

    const cookie = loginResponse.headers["set-cookie"]?.[0];
    expect(cookie).toBeDefined();

    const panelResponse = await request(app).get("/panel").set("Cookie", cookie as string);
    expect(panelResponse.status).toBe(200);
    expect(panelResponse.text).toContain("Rules Extractor - Dashboard");
  });
});
