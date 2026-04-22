import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("admin seed migration", () => {
  it("defines default admin user with hashed password", async () => {
    const migrationPath = path.resolve(process.cwd(), "db/migrations/002_users.sql");
    const sql = await fs.readFile(migrationPath, "utf-8");

    expect(sql).toContain("CREATE EXTENSION IF NOT EXISTS pgcrypto");
    expect(sql).toContain("INSERT INTO app_users");
    expect(sql).toContain("'admin'");
    expect(sql).toContain("'admin1234'");
    expect(sql).toContain("crypt(");
    expect(sql).toContain("ON CONFLICT (username) DO NOTHING");
  });
});
