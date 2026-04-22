# Design: bootstrap-rules-extractor

## Modules

- `crawler`: Playwright navigation + internal URL discovery.
- `cleaner`: semantic extraction from rendered HTML.
- `chunker`: section-aware chunk creation.
- `jobs`: filesystem queue and status transitions.
- `workers`: OpenCode command execution with timeout/retries.
- `processor`: output validation, normalization, dedup, persistence.
- `db`: PostgreSQL pool, migration, repository.
- `api`: process orchestration endpoints.

## Reliability Decisions

- Atomic move between queue folders using filesystem rename.
- Retry counter stored in metadata for crash-safe restarts.
- Processor idempotency via unique hash index in DB.

## Extensibility

- `embedding` nullable column reserved for next phase.
- Clear module boundaries enable future vector index workers.
