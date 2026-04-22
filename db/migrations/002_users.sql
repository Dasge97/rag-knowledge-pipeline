CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS app_users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO app_users (username, password_hash, role)
VALUES ('admin', crypt('admin1234', gen_salt('bf')), 'admin')
ON CONFLICT (username) DO NOTHING;
