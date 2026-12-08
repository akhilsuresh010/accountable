// PreToolUse guard for the reviewer subagent: only commands that read may run.
import fs from "node:fs";

const READERS = new Set(["cat", "cd", "grep", "head", "ls", "tail", "wc"]);
const GIT_READERS = new Set([
  "blame",
  "diff",
  "grep",
  "log",
  "ls-files",
  "merge-base",
  "rev-parse",
  "show",
  "status",
]);
const BRANCH_FLAGS = new Set([
  "-a",
  "-r",
  "-v",
  "-vv",
  "--all",
  "--list",
  "--show-current",
]);
// Options that let a git command write a file or start another program.
// Prefixes, because git accepts shortened option names.
const UNSAFE_GIT_OPTION = /^--(ou|op|ext|textc)/;

// True where the shell would rewrite the text: variables, $(...), $'...' and
// brace expansion. A trailing $ in a pattern and git's @{1} are left alone.
function startsExpansion(rest, quote) {
  if (/^\$[\w({?*@#$!-]/.test(rest)) return true;
  if (quote) return false;
  return /^\$['"]/.test(rest) || /^\{(?![^{},.\s'"]*\})/.test(rest);
}

// Splits a command line into segments of words, or returns null if it uses
// redirection, substitution, variables or anything else that is not allowed.
function parse(command) {
  const text = command.replace(/2>&1|2>\s*\/dev\/null/g, " ");
  const segments = [[]];
  let word = null;
  let quote = null;
  const endWord = () => {
    if (word !== null) segments.at(-1).push(word);
    word = null;
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote === "'") {
      if (char === "'") quote = null;
      else word += char;
    } else if (char === "`" || startsExpansion(text.slice(i), quote)) {
      return null;
    } else if (char === "\\") {
      const next = text[++i] ?? "";
      if (next !== "\n") word = (word ?? "") + next;
    } else if (quote === '"') {
      if (char === '"') quote = null;
      else word += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      word ??= "";
    } else if ("<>()".includes(char)) {
      return null;
    } else if (char === "&" && text[i + 1] !== "&") {
      return null;
    } else if ("|;&\n".includes(char)) {
      if (char === "&") i++;
      endWord();
      segments.push([]);
    } else if (/\s/.test(char)) {
      endWord();
    } else {
      word = (word ?? "") + char;
    }
  }
  endWord();
  return quote ? null : segments.filter((words) => words.length > 0);
}

function isReadOnly([program, ...args]) {
  if (READERS.has(program)) return true;
  if (program !== "git") return false;
  if (args[0] === "--no-pager") args.shift();
  const [subcommand, ...rest] = args;
  if (subcommand === "branch") {
    return rest.every((arg) => BRANCH_FLAGS.has(arg));
  }
  if (!GIT_READERS.has(subcommand)) return false;
  if (subcommand === "grep" && rest.some((arg) => /^-[a-zA-Z]*O/.test(arg))) {
    return false;
  }
  return !rest.some((arg) => UNSAFE_GIT_OPTION.test(arg));
}

const input = JSON.parse(fs.readFileSync(0, "utf8"));
const segments = parse(input.tool_input?.command ?? "");

if (!segments?.every(isReadOnly)) {
  process.stderr.write(
    "Blocked: the reviewer only reads. Use git diff, log, show, status, " +
      "blame, ls-files or grep, or cat, head, tail, wc, ls and grep, " +
      "without redirection or substitution.",
  );
  process.exit(2);
}
