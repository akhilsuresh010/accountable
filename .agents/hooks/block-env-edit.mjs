import fs from "node:fs";
import path from "node:path";

const raw = fs.readFileSync(0, "utf8");
const input = raw.trim() ? JSON.parse(raw) : {};
const args = input?.toolCall?.args ?? {};
const targetPath = args.Path ?? args.path ?? "";

const isDotEnv =
  typeof targetPath === "string" &&
  targetPath.length > 0 &&
  path.basename(targetPath.replace(/\\/g, "/")).toLowerCase() === ".env";

if (isDotEnv) {
  process.stdout.write(
    JSON.stringify({
      decision: "deny",
      reason: "Editing .env is blocked by .agents/hooks.json.",
    }),
  );
} else {
  process.stdout.write(
    JSON.stringify({
      decision: "allow",
    }),
  );
}
