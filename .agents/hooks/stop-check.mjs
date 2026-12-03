import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const raw = fs.readFileSync(0, "utf8");
const input = raw.trim() ? JSON.parse(raw) : {};

if (input.continuationActive || input.fullyIdle === false) {
  process.stdout.write(JSON.stringify({}));
  process.exit(0);
}

if (
  input.terminationReason &&
  input.terminationReason !== "NO_TOOL_CALL"
) {
  process.stdout.write(JSON.stringify({}));
  process.exit(0);
}

const repoRoot = input.cwd
  ? path.resolve(input.cwd)
  : path.resolve(import.meta.dirname, "..", "..");

const result =
  process.platform === "win32"
    ? spawnSync("npm.cmd run check:quick", {
        cwd: repoRoot,
        encoding: "utf8",
        shell: true,
      })
    : spawnSync("npm", ["run", "check:quick"], {
        cwd: repoRoot,
        encoding: "utf8",
      });

if (result.status === 0) {
  process.stdout.write(JSON.stringify({}));
  process.exit(0);
}

const combined = [result.stdout, result.stderr]
  .filter(Boolean)
  .join("\n")
  .trim();
const maxChars = 4000;
const snippet =
  combined.length > maxChars
    ? `... (truncated)\n${combined.slice(-maxChars)}`
    : combined;

process.stdout.write(
  JSON.stringify({
    decision: "continue",
    reason: `npm run check:quick failed (exit ${result.status ?? "unknown"}). Fix the failures below:\n\n${snippet}`,
  }),
);
