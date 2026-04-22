import { spawn } from "node:child_process";

function shellEscape(value: string): string {
  return `'${value.replace(/'/g, `'"'"'`)}'`;
}

function buildCommand(template: string, files: { prompt: string; input: string; output: string }): string {
  return template
    .replaceAll("{{prompt}}", shellEscape(files.prompt))
    .replaceAll("{{input}}", shellEscape(files.input))
    .replaceAll("{{output}}", shellEscape(files.output));
}

export async function runOpenCodeCommand(
  template: string,
  files: { prompt: string; input: string; output: string },
  timeoutMs: number
): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
  const command = buildCommand(template, files);
  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      shell: true,
      stdio: ["ignore", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";

    const timeout = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`OpenCode command timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });

    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });

    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });

    child.on("close", (exitCode) => {
      clearTimeout(timeout);
      resolve({ stdout, stderr, exitCode });
    });
  });
}
