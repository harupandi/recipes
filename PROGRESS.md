# Progress log

## Current status

- **Week 1: Foundation + recipe library**: in progress. 2 of 7 items done (scaffold, Drizzle + SQLite schema and first migration).

## Decisions

- 2026-12-12: Project lives in WSL (`/home/bryan/src/recipes-app`). Run node/npm/docker commands inside WSL, not through the Windows UNC path, to avoid npm path problems.

- 2026-12-12: Scaffolded with create-next-app (Next 16.5, React 19, Tailwind 4, App Router, src/ dir, npm). This Next version differs from older docs (cacheComponents and partialPrefetching enabled in next.config.ts); AGENTS.md says to read node_modules/next/dist/docs before writing Next code, so do that.
- 2026-12-12: shadcn/ui initialised with defaults (style base-nova, built on @base-ui/react). Its cn() helper comes from the "cn" npm package, not clsx+tailwind-merge. Left as generated.
- 2026-12-12: Removed the unused default SVGs from public/. Added /data to .gitignore (SQLite db lives there).
- 2026-12-12: git repo on branch main. Git author for this repo (local config only): Bryan Pineda <bryan.pinedag@hotmail.com>. First commit c255eaf.
- 2026-12-12: SQLite driver = better-sqlite3 (not node:sqlite or libSQL). Most common Drizzle pairing, synchronous, prebuilt binaries. Next auto-externalizes it, no config needed.
- 2026-12-12: Next has cacheComponents on, so any page that queries the DB must call connection() (from next/server) inside a <Suspense> boundary, or the query runs at build time during prerender. Use this from the recipe pages onward.
- 2026-12-12: FK rules: deleting a recipe cascades to its recipe_ingredients and week_plan_recipes (grocery_items keep their copied names, D5); deleting an ingredient that is in use is blocked (merge instead); grocery_items.ingredient_id is set to null if its ingredient is deleted.
- 2026-12-12: Ingredient names are unique case-insensitively via a unique index on lower(name). Dates (week_start, last_made_at) are text "YYYY-MM-DD"; timestamps are integer seconds (Drizzle mode timestamp).
- 2026-12-12: Migration runner is scripts/migrate.mjs (plain JS, runs with bare node in Docker). Generate with npm run db:generate, apply with npm run db:migrate. Migrations in ./drizzle are committed.
- 2026-12-12: CI secret scanning uses gitleaks/gitleaks-action (free for personal accounts, which harupandi is; an organization would need a GITLEAKS_LICENSE secret). Actions pinned by SHA per the CLAUDE.md guardrail; when bumping, look up the new SHA with git ls-remote.
- 2026-12-12: Tooling gotcha: run WSL commands from PowerShell (wsl.exe -d Ubuntu -- ...) or avoid Unix paths as arguments in Git Bash, which rewrites them to C:/Program Files/Git/...; nested quotes and backticks break inline scripts, so write files with the file tools.

## Sessions

### 2026-12-12
- Read the roadmap, created `CLAUDE.md` (session-start summary, context saving, explain-the-code rules) and this file.
- Scaffolded Next.js + Tailwind + shadcn/ui; build and lint pass; home page shows a shadcn Button.
- Committed the scaffold (c255eaf) after setting the repo-local git author.
- Added Drizzle + better-sqlite3: src/db/schema.ts (6 tables), src/db/index.ts (connection), drizzle.config.ts, scripts/migrate.mjs, migration drizzle/0000_normal_ultimo.sql. Verified on a throwaway DB: case-insensitive unique ingredient, FK blocks, cascade delete. Typecheck, lint, build pass.
- Committed as 40cc9c0 (not pushed; origin is git@github.com:harupandi/recipes.git).
- Added CI workflow .github/workflows/ci.yml: gitleaks secret scan (full history) plus lint, typecheck, migration drift check, migration apply on a fresh DB, and build. All actions pinned to full commit SHAs (checkout v7.0.1, setup-node v7.2.0, gitleaks-action v3.0.0), each SHA verified against the GitHub API. Local checks: YAML parses, drift check says no schema changes. The workflow itself has not run on GitHub yet (nothing pushed).
- Added guardrails to CLAUDE.md: SHA pinning, CI, WSL/file-editing rules, git commit/push policy.
- Next: Dockerfile + docker-compose.yml with the /data volume, migrations on startup.
