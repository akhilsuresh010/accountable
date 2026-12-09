# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings (including any `docs/spec.md`, `docs/specs/*.md`, or `.env.example` drift), what the person corrected (including late fixes after Build), and what the checks or `ui-check` caught.
2. For a mistake that has happened twice, add the correction to `AGENTS.md` or `docs/Review.md`, or suggest a change to `docs/STANDARDS.md` for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove or update anything out of date across `AGENTS.md`, `docs/TECH_STACK.md`, `docs/specs/`, and agent/subagent definitions in `.agents/` and `.claude/`.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
