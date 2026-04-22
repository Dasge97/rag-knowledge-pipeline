ALTER TABLE business_rules
  ADD COLUMN IF NOT EXISTS rule_type TEXT,
  ADD COLUMN IF NOT EXISTS scope TEXT,
  ADD COLUMN IF NOT EXISTS product_name TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS intent TEXT,
  ADD COLUMN IF NOT EXISTS context TEXT,
  ADD COLUMN IF NOT EXISTS reason TEXT,
  ADD COLUMN IF NOT EXISTS keywords TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS applicability TEXT,
  ADD COLUMN IF NOT EXISTS source_chunk_id TEXT,
  ADD COLUMN IF NOT EXISTS evidence_text TEXT,
  ADD COLUMN IF NOT EXISTS schema_version TEXT,
  ADD COLUMN IF NOT EXISTS confidence DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS semantic_hash TEXT;

UPDATE business_rules
SET
  rule_type = COALESCE(rule_type, 'operation'),
  scope = COALESCE(scope, 'general'),
  intent = COALESCE(intent, CONCAT('Aplicar la accion definida: ', action, '.')),
  context = COALESCE(context, CONCAT('Aplica cuando: ', condition, '.')),
  reason = COALESCE(reason, 'Regla heredada de extraccion v1.'),
  keywords = COALESCE(keywords, ARRAY[]::TEXT[]),
  applicability = COALESCE(applicability, 'Aplica de forma general.'),
  source_chunk_id = COALESCE(source_chunk_id, chunk_id),
  evidence_text = COALESCE(evidence_text, full_text),
  schema_version = COALESCE(schema_version, '1.0'),
  confidence = COALESCE(confidence, 0.6)
WHERE
  rule_type IS NULL
  OR scope IS NULL
  OR intent IS NULL
  OR context IS NULL
  OR reason IS NULL
  OR applicability IS NULL
  OR source_chunk_id IS NULL
  OR evidence_text IS NULL
  OR schema_version IS NULL
  OR confidence IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_business_rules_rule_type'
  ) THEN
    ALTER TABLE business_rules
      ADD CONSTRAINT chk_business_rules_rule_type
      CHECK (rule_type IN ('safety', 'operation', 'transport', 'recommendation', 'restriction'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_business_rules_scope'
  ) THEN
    ALTER TABLE business_rules
      ADD CONSTRAINT chk_business_rules_scope
      CHECK (scope IN ('product', 'category', 'general'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_business_rules_scope ON business_rules(scope);
CREATE INDEX IF NOT EXISTS idx_business_rules_rule_type ON business_rules(rule_type);
CREATE INDEX IF NOT EXISTS idx_business_rules_product_name ON business_rules(product_name);
CREATE INDEX IF NOT EXISTS idx_business_rules_category ON business_rules(category);
CREATE INDEX IF NOT EXISTS idx_business_rules_schema_version ON business_rules(schema_version);
CREATE UNIQUE INDEX IF NOT EXISTS idx_business_rules_semantic_hash ON business_rules(semantic_hash) WHERE semantic_hash IS NOT NULL;
