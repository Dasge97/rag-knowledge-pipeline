# RAG Knowledge Pipeline

Pipeline autoalojado para extraer reglas de negocio desde webs corporativas y convertirlas en conocimiento estructurado listo para RAG.

## What this product does

- Rastrea una web corporativa (incluyendo contenido renderizado con JavaScript).
- Limpia y divide el contenido en chunks útiles.
- Crea jobs en filesystem por chunk.
- Ejecuta extracción de reglas vía OpenCode CLI (sin APIs LLM externas).
- Refina y valida reglas con esquema enriquecido v2.
- Deduplica y persiste reglas en PostgreSQL.
- Ofrece panel web para operación y monitorización.

## Core capabilities

- **Extraction model v2**: reglas con `rule_type`, `scope`, `intent`, `context`, `reason`, `keywords`, `confidence`, `applicability`.
- **Two-pass processing**: extractor + refiner semántico antes de persistir.
- **Operational safety**: jobs en `pending/running/done/error`, reintentos y tolerancia a fallos.
- **Production-ready API**: endpoints para crawl, worker, processor, run-all y estado.
- **Secure operations**: sesión obligatoria para endpoints operativos, rate-limit y cabeceras seguras.

## High-level architecture

`API -> crawler -> cleaner -> chunker -> job builder -> worker (OpenCode) -> processor/refiner -> PostgreSQL`

## Rule schema (v2)

```json
{
  "rule_type": "safety | operation | transport | recommendation | restriction",
  "scope": "product | category | general",
  "product_name": "string | null",
  "category": "string | null",
  "condition": "string",
  "action": "string",
  "intent": "string",
  "context": "string",
  "reason": "string",
  "keywords": ["string"],
  "full_text": "string",
  "source_url": "string",
  "schema_version": "2.0",
  "confidence": 0.85,
  "applicability": "string",
  "evidence_text": "string"
}
```

## Project structure

```txt
src/
  api/
  auth/
  chunker/
  cleaner/
  config/
  crawler/
  db/
  jobs/
  processor/
  services/
  web/
  workers/
db/migrations/
jobs/
prompts/
tests/
```

## Quick start

1. Setup environment

```bash
cp .env.example .env
npm install
npm run playwright:install
```

2. Start database and run migrations

```bash
docker compose up -d postgres
npm run migrate
```

3. Run API

```bash
npm run start
```

4. Open web panel

`http://localhost:3000/login`

## API endpoints

- `GET /health`
- `POST /crawl`
- `GET /jobs`
- `GET /jobs/:id`
- `POST /workers/run-once`
- `POST /processor/run-once`
- `POST /pipeline/run-all`
- `GET /pipeline/status`
- `GET /rules`

## Web panel

The panel provides:

- Crawl launch with depth/page controls.
- Queue progress and processing status.
- One-shot worker/processor actions.
- Background `run-all` orchestration status.
- Latest persisted enriched rules.

## Operational notes

- `POST /crawl` creates jobs only; it does not process them automatically.
- Use `POST /pipeline/run-all` to process all pending jobs asynchronously.
- `GET /pipeline/status` reports live run-all progress.
- `jobs/error` keeps failed jobs for audit and retry analysis.

## Security notes

- Keep `.env` secrets out of version control.
- Change bootstrap admin credentials immediately in production.
- Keep OpenCode command and runtime aligned with installed CLI behavior.

## Commands

- `npm run start` — start API
- `npm run worker:loop` — continuous worker loop
- `npm run worker:once` — process one pending job
- `npm run processor:once` — process done jobs once
- `npm run migrate` — run SQL migrations
- `npm run test` — run tests
