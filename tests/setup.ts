import path from "node:path";

process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5432/rules_extractor_test";
process.env.OPENCODE_CMD ??= "opencode run --prompt-file {{prompt}} --input-file {{input}} --output-file {{output}}";
process.env.JOBS_BASE_PATH ??= path.resolve(process.cwd(), "jobs");
