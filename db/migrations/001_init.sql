CREATE TABLE IF NOT EXISTS business_rules (
  id BIGSERIAL PRIMARY KEY,
  source_url TEXT NOT NULL,
  page_title TEXT NOT NULL,
  chunk_id TEXT NOT NULL,
  condition TEXT NOT NULL,
  action TEXT NOT NULL,
  full_text TEXT NOT NULL,
  normalized_hash TEXT NOT NULL,
  embedding DOUBLE PRECISION[] NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_business_rules_hash ON business_rules(normalized_hash);
CREATE INDEX IF NOT EXISTS idx_business_rules_source_url ON business_rules(source_url);
CREATE INDEX IF NOT EXISTS idx_business_rules_created_at ON business_rules(created_at DESC);
