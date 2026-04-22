# Spec: bootstrap-rules-extractor

## Requirements

1. The system MUST crawl internal pages from a base URL with max depth and max pages controls.
2. The system MUST clean rendered HTML and produce analysis-ready text blocks.
3. The system MUST split cleaned text into chunks with configurable size and overlap.
4. The system MUST create one filesystem job per chunk with prompt/input/metadata/status.
5. The worker MUST execute OpenCode/Codex command per pending job and produce `output.json`.
6. The processor MUST validate output schema and persist unique business rules.
7. The API MUST expose endpoints for crawl, jobs, worker run-once, processor run-once, rules and health.

## Scenarios

### Requirement 1: Crawl controls
- Given a base URL and limits for depth/pages
- When crawling starts
- Then only internal URLs are discovered and limits are respected

### Requirement 2: Cleaning quality
- Given rendered HTML with navigation/scripts and content blocks
- When cleaning runs
- Then noise is removed and meaningful text structures are preserved

### Requirement 3: Chunking policy
- Given cleaned text and chunk settings
- When chunking runs
- Then chunks are generated with bounded size and overlap metadata

### Requirement 4: Filesystem jobs
- Given N chunks
- When job building runs
- Then one folder per chunk is created with metadata/input/prompt/status

### Requirement 5: Worker execution
- Given a pending job with prompt/input
- When worker runs once
- Then job transitions state and writes/collects extraction output

### Requirement 6: Output processing
- Given a done job with extraction JSON
- When processor runs
- Then schema is validated, invalid rows are dropped and valid rows can be persisted uniquely

### Requirement 7: API surface
- Given the running service
- When endpoints are requested
- Then health/jobs/crawl/worker/processor/rules routes respond with expected shapes

## Output Schema

```json
[
  {
    "condition": "string",
    "action": "string",
    "full_text": "string"
  }
]
```
