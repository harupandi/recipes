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

- (none yet)
