# Progress log

## Current status

- **Week 1: Foundation + recipe library**: in progress. 1 of 7 items done (scaffold).

## Decisions

- 2026-12-12: Project lives in WSL (`/home/bryan/src/recipes-app`). Run node/npm/docker commands inside WSL, not through the Windows UNC path, to avoid npm path problems.

- 2026-12-12: Scaffolded with create-next-app (Next 16.5, React 19, Tailwind 4, App Router, src/ dir, npm). This Next version differs from older docs (cacheComponents and partialPrefetching enabled in next.config.ts); AGENTS.md says to read node_modules/next/dist/docs before writing Next code, so do that.
- 2026-12-12: shadcn/ui initialised with defaults (style base-nova, built on @base-ui/react). Its cn() helper comes from the "cn" npm package, not clsx+tailwind-merge. Left as generated.
- 2026-12-12: Removed the unused default SVGs from public/. Added /data to .gitignore (SQLite db lives there).
- 2026-12-12: git repo initialised on branch main; files staged but nothing committed yet.

## Sessions

### 2026-12-12
- Read the roadmap, created `CLAUDE.md` (session-start summary, context saving, explain-the-code rules) and this file.
- Scaffolded Next.js + Tailwind + shadcn/ui; build and lint pass; home page shows a shadcn Button.
- Next: Drizzle + SQLite with the full schema from section 5 and the first migration.
