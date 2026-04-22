# Proposal: bootstrap-rules-extractor

## Intent

Construir una base de produccion para extraer reglas de negocio desde webs corporativas sin APIs LLM externas, usando OpenCode/Codex local por CLI y cola de jobs en filesystem.

## Scope

- API Express para orquestar crawl, worker y processor.
- Crawler Playwright con limites de dominio/profundidad/paginas.
- Cleaner robusto y chunking seccional con overlap.
- Job builder por chunk y worker con reintentos.
- Processor de output JSON con validacion y deduplicacion.
- Persistencia de reglas en PostgreSQL.

## Out of Scope

- Embeddings reales.
- Indexado vectorial y chatbot runtime.
