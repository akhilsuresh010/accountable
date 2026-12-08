import fs from "node:fs";
import path from "node:path";

const raw = fs.readFileSync(0, "utf8");
const input = raw.trim() ? JSON.parse(raw) : {};
const targetPath =
  input.tool_input?.file_path ?? input.tool_input?.notebook_path ?? "";

const isDotEnv =
  path.basename(targetPath.replace(/\\/g, "/")).toLowerCase() === ".env";

// Print nothing otherwise: an "allow" decision would skip the permission prompt.
if (isDotEnv) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          "Editing .env is blocked by .claude/settings.json.",
      },
    }),
  );
}
