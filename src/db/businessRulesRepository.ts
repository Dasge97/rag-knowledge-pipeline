import { pool } from "./pool.js";

export interface PersistBusinessRuleInput {
  sourceUrl: string;
  pageTitle: string;
  chunkId: string;
  condition: string;
  action: string;
  fullText: string;
  normalizedHash: string;
}

export async function insertBusinessRule(input: PersistBusinessRuleInput): Promise<boolean> {
  const query = `
    INSERT INTO business_rules (
      source_url,
      page_title,
      chunk_id,
      condition,
      action,
      full_text,
      normalized_hash
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (normalized_hash) DO NOTHING
    RETURNING id
  `;

  const result = await pool.query(query, [
    input.sourceUrl,
    input.pageTitle,
    input.chunkId,
    input.condition,
    input.action,
    input.fullText,
    input.normalizedHash
  ]);

  return (result.rowCount ?? 0) > 0;
}

export async function listBusinessRules(limit = 200): Promise<unknown[]> {
  const query = `
    SELECT id, source_url, page_title, chunk_id, condition, action, full_text, created_at
    FROM business_rules
    ORDER BY created_at DESC
    LIMIT $1
  `;

  const result = await pool.query(query, [limit]);
  return result.rows;
}
