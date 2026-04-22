import { pool } from "./pool.js";

export interface AuthenticatedUser {
  id: number;
  username: string;
  role: string;
}

export async function verifyUserCredentials(username: string, password: string): Promise<AuthenticatedUser | null> {
  const query = `
    SELECT id, username, role
    FROM app_users
    WHERE username = $1
      AND password_hash = crypt($2, password_hash)
    LIMIT 1
  `;

  const result = await pool.query<AuthenticatedUser>(query, [username, password]);
  return result.rows[0] ?? null;
}

export async function hasDefaultAdminPassword(): Promise<boolean> {
  const query = `
    SELECT 1
    FROM app_users
    WHERE username = 'admin'
      AND password_hash = crypt('admin1234', password_hash)
    LIMIT 1
  `;

  const result = await pool.query(query);
  return (result.rowCount ?? 0) > 0;
}
