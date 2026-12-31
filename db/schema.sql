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

CREATE TABLE IF NOT EXISTS bank_questions (
  id TEXT PRIMARY KEY,
  content_key TEXT UNIQUE NOT NULL,
  pool_key TEXT NOT NULL,
  grade SMALLINT NOT NULL,
  subject TEXT NOT NULL,
  concept_id TEXT NOT NULL,
  difficulty SMALLINT NOT NULL,
  track TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bank_questions_serve
  ON bank_questions (grade, subject, concept_id, difficulty, track);

CREATE TABLE IF NOT EXISTS bank_labs (
  id TEXT PRIMARY KEY,
  content_key TEXT UNIQUE NOT NULL,
  grade_min SMALLINT NOT NULL,
  grade_max SMALLINT NOT NULL,
  kind TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bank_labs_grade
  ON bank_labs (grade_min, grade_max);
