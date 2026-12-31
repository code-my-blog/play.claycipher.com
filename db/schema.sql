-- AstroBubby Save-Progress Schema for Neon Serverless Postgres
-- Optional: Vercel API routes also auto-create these tables on first request.

CREATE TABLE IF NOT EXISTS explorer_accounts (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  parent_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS player_progress (
  account_id TEXT PRIMARY KEY REFERENCES explorer_accounts(id) ON DELETE CASCADE,
  state_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_explorer_accounts_lower_username
  ON explorer_accounts (lower(username));
