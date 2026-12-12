# Recipes app: working instructions for Claude

Full plan lives in [project-roadmap.md](project-roadmap.md). Read it for scope, data model, design decisions (D1–D8) and weekly checklists. Progress and decisions are logged in [PROGRESS.md](PROGRESS.md).

## Session start (always)

As soon as a session starts, **before doing anything else**:
1. Read `PROGRESS.md` and `project-roadmap.md`.
2. Give the user a short summary: what was done last session, which roadmap week/items are done, and what is next.

## While coding

- Follow the roadmap order. New ideas go to the Backlog (§10), not the current week.
- Meet the Definition of Done for every item: works in Docker, works on a phone screen, data survives a container restart.
- Tick roadmap checkboxes (`- [x]`) as items are completed.
- Prefer simple solutions; this is a 2-user home app.

## Saving context (always)

- Record every non-trivial decision (what, why, alternatives rejected) in `PROGRESS.md` under "Decisions", with the date.
- At the end of each work chunk, add a session entry to `PROGRESS.md`: what was done, what's next, open questions.
- If a decision changes something in the roadmap, update the roadmap too.

## Communication (always)

After each piece of work, give the user:
1. **A brief summary** of what was done.
2. **A technical explanation** of each segment/function/file of code written: what it does and why, with the TypeScript/React/Next.js concepts involved explained (types, generics, async/await, server vs client components, server actions, etc.). The user is learning TypeScript, so explain the language features used, not just the logic.

## Guardrails and agreements

When the user says "Update CLAUDE.md with this" (or similar wording), add the guardrail or agreement to this section, in one concise line each.

- **GitHub Actions supply chain:** in any workflow, pin every `uses:` to the full 40-character commit SHA, never a tag or branch like `v4` or `v6`. Add the human-readable version as a trailing comment (`# v7.0.1`). Look the SHA up with `git ls-remote --tags https://github.com/<owner>/<repo>.git` (for annotated tags use the `^{}` line); never write one from memory. Keep `permissions:` at the minimum each job needs.
- **CI:** `.github/workflows/ci.yml` runs secret scan (gitleaks), lint, typecheck, migration drift check, migration apply and build. When adding a new check (tests, etc.), add it there.
- **Shell and files (WSL):** run commands in WSL via PowerShell (`wsl.exe -d Ubuntu -- bash -lc "..."`). Don't pass Unix paths from Git Bash (it rewrites them), don't build files with nested quotes or heredocs in one-liners, and don't rewrite files with PowerShell `Get-Content`/`Set-Content` (it corrupts UTF-8 like `§`). Create and edit files with the file tools.
- **Red CI is stop-the-line:** when a CI step fails, fix the root cause before starting any new roadmap item. Read the failing log, reproduce locally with the same command (on a clean checkout state when the failure might be environment-related), commit the fix separately, and confirm green before moving on. Never weaken or skip a check to get green; a gitleaks false positive gets a narrow, commented allowlist entry. A real leaked secret takes priority over everything: rotate the credential first, then clean history.
- **Git:** commit only when asked; never push unless explicitly asked. Author is set locally for this repo.
