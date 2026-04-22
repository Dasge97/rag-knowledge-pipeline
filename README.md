# Rules Extractor

Pipeline modular para extraer reglas de negocio desde webs corporativas usando scraping + jobs en filesystem + ejecucion de OpenCode/Codex por CLI local.

## Stack

- Node.js + TypeScript + Express
- PostgreSQL
- Playwright
- Docker + docker-compose
- Filesystem local para jobs

## Arquitectura

`API -> crawler -> cleaner -> chunker -> job builder -> worker -> output.json -> processor -> PostgreSQL`

## Estructura

```txt
src/
  api/
  config/
  crawler/
  cleaner/
  chunker/
  jobs/
  workers/
  processor/
  db/
  services/
  utils/
  types/
scripts/
jobs/
  pending/
  running/
  done/
  error/
prompts/
docker/
db/migrations/
openspec/changes/bootstrap-rules-extractor/
```

## Arranque rapido

1) Crear entorno:

```bash
cp .env.example .env
npm install
npm run playwright:install
```

2) Levantar postgres y aplicar migraciones:

```bash
docker compose up -d postgres
npm run migrate
```

3) Arrancar API:

```bash
npm run start
```

4) Abrir panel web:

`http://localhost:3000/login`

## Endpoints

- `POST /crawl`
- `GET /jobs`
- `GET /jobs/:id`
- `POST /workers/run-once`
- `POST /processor/run-once`
- `GET /rules`
- `GET /health`

## Panel web (Bootstrap)

- Login: `GET /login`
- Dashboard: `GET /panel`
- Logout: `POST /logout`

Credenciales iniciales:

- usuario: `admin`
- contrasena: `admin1234`

Desde el panel puedes:

- iniciar crawl
- ejecutar worker run-once
- ejecutar processor run-once
- monitorizar `pending/running/done/error`
- ver reglas persistidas

## Seguridad operativa

- Los endpoints operativos (`/crawl`, `/jobs`, `/jobs/:id`, `/workers/run-once`, `/processor/run-once`, `/pipeline/run-all`, `/rules`) requieren sesion autenticada.
- `/health` queda publico para observabilidad.
- Se aplican rate limits para login y acciones de escritura.
- Se usan cabeceras de seguridad (`helmet`) y cookies de sesion `httpOnly` + `sameSite=strict`.
- La credencial por defecto `admin/admin1234` es solo de bootstrap: cambiala tras el primer acceso.

## Ejemplos curl

```bash
curl -X POST http://localhost:3000/crawl \
  -H "Content-Type: application/json" \
  -d '{"baseUrl":"https://example.com","maxDepth":2,"maxPages":15}'
```

```bash
curl http://localhost:3000/jobs
curl -X POST http://localhost:3000/workers/run-once
curl -X POST http://localhost:3000/processor/run-once
curl http://localhost:3000/rules
```

## Jobs por chunk

Cada job se crea en `jobs/pending/<jobId>/` con:

- `metadata.json`
- `input.txt`
- `prompt.txt`
- `status.json`

El worker mueve jobs entre `pending/running/done/error`.

## OpenCode CLI

La variable `OPENCODE_CMD` soporta placeholders:

- `{{prompt}}`
- `{{input}}`
- `{{output}}`

Ejemplo:

```bash
OPENCODE_CMD="opencode run --prompt-file {{prompt}} --input-file {{input}} --output-file {{output}}"
```

## Evolucion a RAG

La tabla `business_rules` ya incluye columna `embedding` nullable para fase 2 (vectorizacion y busqueda semantica).
