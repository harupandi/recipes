# 🍳 Recipes

A small self-hosted web app for planning the week's meals. Pick the recipes you want to cook this week, get one combined grocery list, mark what you already have, and share the final list as text (WhatsApp, copy/paste).

Built for **2 people on a home network**: no accounts and no login. All data is shared.

---

## Table of contents

1. [Product scope](#1-product-scope)
2. [Core flow](#2-core-flow)
3. [Tech stack](#3-tech-stack)
4. [Design decisions](#4-design-decisions)
5. [Data model](#5-data-model)
6. [Grocery list rules](#6-grocery-list-rules)
7. [Share format](#7-share-format)
8. [Running with Docker](#8-running-with-docker)
9. [Roadmap](#9-roadmap)
10. [Backlog](#10-backlog)
11. [Working agreement](#11-working-agreement)
12. [Out of scope (for now)](#12-out-of-scope-for-now)

---

## 1. Product scope

**Problem:** Every week we pick a few recipes (usually about 4), work out the combined groceries, leave out what's already at home, and send the list to each other.

**Users:** 2 people, one shared instance, no user accounts.

**What the app does:**

- Stores a **recipe library**. Each recipe has instructions (if available) and/or a link to the video it came from.
- Lets anyone **add new recipes** and edit existing ones.
- Keeps a **weekly plan**: which recipes were chosen for a given week.
- Builds a **grocery list** for that week from the chosen recipes.
- Lets you **tick off what you already have**, which leaves a final shopping list.
- **Shares** the final list as plain text (WhatsApp, clipboard).
- Keeps **history**: past weeks and their lists stay available.

---

## 2. Core flow

```
 Recipe library ──► Pick this week's recipes ──► Combined ingredient list
       ▲                                                   │
   Add / edit recipes                       Mark "I already have this"
   (create new ingredients on the fly)                     │
                                        Final grocery list ──► Copy / Share to WhatsApp
```

---

## 3. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | UI and backend in one codebase. Server actions mean no separate API service. |
| UI | **Tailwind CSS + shadcn/ui** | Fast to build, works well on a phone |
| Database | **SQLite** | One file, no DB container, backups are a file copy. More than enough for 2 users. |
| ORM / migrations | **Drizzle ORM + drizzle-kit** | Typed schema in TypeScript, plain SQL migrations |
| File storage (later) | Local folder `/data/uploads` | Recipe photos, no cloud needed |
| Container | **Single Docker image** + `docker compose` | `docker compose up` and it runs |
| Phone access / HTTPS | **Tailscale** (or Caddy on the LAN) | The share sheet and clipboard APIs need HTTPS on phones (see below) |

> ⚠️ **HTTPS matters.** Phone browsers only allow `navigator.share` (the native share sheet) and the clipboard API on HTTPS pages. On plain `http://192.168.x.x` the Share button will not work. Tailscale gives free HTTPS certificates and lets us reach the app away from home without opening router ports.

**Prerequisites (already installed):** Docker Desktop, Node.js, VS Code.

---

## 4. Design decisions

| # | Decision | Details |
|---|---|---|
| D1 | **No users / no auth** | Everything is anonymous and shared. The app is only reachable on the home network / Tailscale. |
| D2 | **Structured ingredients** | Recipe ingredients point to a shared, canonical `ingredients` table. "Onion" in two recipes is the **same row**, so the grocery list can merge them. |
| D3 | **Create ingredients on the fly** | When editing a recipe, the ingredient field **autocompletes** from existing ingredients. If the ingredient doesn't exist, you can **create it inline** without leaving the form. |
| D4 | **No unit conversion** | We store quantity and unit **as the recipe says** (e.g. `300 ml`, `2 cups`, `1 can`). The app never converts units. Mismatched units are shown side by side and **a person decides** how much to buy. We may standardize units later (see backlog). |
| D5 | **Grocery list is a saved copy** | When a list is generated, its items are **copied** into `grocery_items`. Editing a recipe later does **not** change past lists, and manual items can be added. |
| D6 | **A week = Monday start date** | Each weekly plan is identified by the date of its Monday (`week_start`). One plan per week. |
| D7 | **Instructions and video are both optional** | A recipe can have written instructions, a video link, or both. |
| D8 | **Single container, data in a volume** | All persistent data (`recipes.db`, uploads) lives in `/data`, mounted from the host. |

---

## 5. Data model

```
recipes
  id              integer PK
  title           text, required
  description     text, nullable
  instructions    text (markdown), nullable
  video_url       text, nullable
  source_url      text, nullable
  servings        integer, nullable
  image_path      text, nullable          -- sprint 7
  tags            text, nullable          -- sprint 7 (may become its own table)
  last_made_at    date, nullable          -- sprint 7
  created_at      timestamp
  updated_at      timestamp

ingredients                                -- one canonical row per ingredient
  id              integer PK
  name            text, unique (case-insensitive), required   -- "onion"
  category        text, nullable          -- produce | dairy | meat | pantry | frozen | other
  is_staple       boolean, default false  -- sprint 8: salt, oil… default to "have it"
  created_at      timestamp

recipe_ingredients                         -- what a recipe needs, as written
  id              integer PK
  recipe_id       FK → recipes (cascade delete)
  ingredient_id   FK → ingredients
  quantity        text, nullable          -- kept as text: "1/2", "2", "a pinch"
  unit            text, nullable          -- free text: "ml", "g", "cup", "can"
  note            text, nullable          -- "finely chopped"
  is_optional     boolean, default false
  position        integer                 -- display order

week_plans                                 -- tracks each week
  id              integer PK
  week_start      date, unique            -- Monday of that week
  status          text                    -- draft | finalized
  notes           text, nullable
  created_at      timestamp

week_plan_recipes
  week_plan_id    FK → week_plans (cascade delete)
  recipe_id       FK → recipes
  PRIMARY KEY (week_plan_id, recipe_id)

grocery_items                              -- saved copy of a week's list (D5)
  id              integer PK
  week_plan_id    FK → week_plans (cascade delete)
  ingredient_id   FK → ingredients, nullable   -- null for manual items
  name            text                    -- copied, so history survives renames
  category        text, nullable
  amounts         text                    -- e.g. "300 ml (Curry) + 2 cups (Pancakes)"
  source          text                    -- recipe | manual
  have_it         boolean, default false  -- "I already have this"
  bought          boolean, default false  -- sprint 8: shopping mode
  position        integer
```

> `quantity` is stored as **text** on purpose (D4). We are not doing math across units, and recipes say things like "1/2" or "a pinch".

---

## 6. Grocery list rules

1. Collect all `recipe_ingredients` for the recipes in the week's plan.
2. **Group by `ingredient_id`**, so each ingredient appears **once** on the list.
3. For each ingredient, list the amounts **as written**, with the recipe each comes from:
   - Same unit and both numeric → the app **may** add them up (`2 + 1 onion → 3`). This is optional; when in doubt, show both.
   - Different or missing units → **show them side by side**, e.g. `Milk — 300 ml (Curry) + 2 cups (Pancakes)`.
4. Copy the result into `grocery_items` (D5) and sort by category.
5. **Step 1, "What do I have?":** checklist of all items. Ticking one sets `have_it = true`.
6. **Step 2, "Final list":** only items with `have_it = false`, plus manual items.
7. **Regenerate** rebuilds the list from the current recipes and **warns** that ticks and manual items will be reset.

---

## 7. Share format

Plain text, WhatsApp-friendly (emoji headers, one item per line):

```
🛒 Groceries – week of Dec 14
(Pasta bake, Tacos, Curry, Salmon bowls)

🥬 Produce
- Onion — 2 + 1
- Cilantro — 1 bunch
🥛 Dairy
- Milk — 300 ml + 2 cups
- Cheddar — 200 g
🥫 Pantry
- Coconut milk — 2 cans
➕ Other
- Paper towels
```

- **Copy** button → clipboard.
- **Share** button → native share sheet (`navigator.share`), which works with WhatsApp. Needs HTTPS.

---

## 8. Running with Docker

Target setup (built in Sprint 1):

```yaml
# docker-compose.yml
services:
  recipes:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./data:/data              # recipes.db + uploads live here
    environment:
      DATABASE_URL: file:/data/recipes.db
    restart: unless-stopped
```

```powershell
docker compose up -d --build
```

Then open `http://localhost:3000` on the PC, or `http://<pc-ip>:3000` from a phone on the same Wi-Fi. HTTPS through Tailscale is set up in Sprint 3.

**Backups:** the whole database is `./data/recipes.db`. Copy that file to back it up. Nightly backups are automated in Sprint 5.

---

## 9. Roadmap

**Pace:** about **3 hours per week**, building with Claude Code. Each week ends with a tagged release that runs in Docker and is tested on a phone.

### Milestones

| Milestone | Week | Release | Outcome |
|---|---|---|---|
| M1: Foundation | 1 | v0.2 | App runs in Docker; recipes can be added from a phone |
| M2: Planning | 2 | v0.4 | Structured ingredients + weekly plan |
| **M3: MVP** | **3** | **v1.0** | **Grocery list generated and sent on WhatsApp** |
| M4: Usability | 4 | v1.1 | Tags, photos, installable on the phone |
| M5: Reliability | 5 | v1.2 | Backups, staples, shopping mode |
| M6+: Backlog | 6+ | v1.3+ | One backlog item per week |

---

### Week 1: Foundation + recipe library → `v0.2`

**Goal:** The app runs in Docker and both of us can add recipes from a phone.

- [x] Scaffold Next.js + TypeScript + Tailwind + shadcn/ui
- [ ] Drizzle + SQLite, full schema from §5, first migration
- [ ] Multi-stage `Dockerfile` + `docker-compose.yml` with the `/data` volume; migrations run on startup
- [ ] Recipes: create / edit / delete (title, description, instructions as markdown, video URL, source URL, servings)
- [ ] Recipe list page with search by title
- [ ] Recipe detail page: rendered instructions, clickable video link (YouTube embed if easy)
- [ ] Seed script with ~10 real recipes (from a text file we prepare)

**Done when:**
- `docker compose up` works from a clean clone
- The app opens on a phone over the LAN
- Data survives `docker compose down` / `up`
- A recipe can be added and edited from a phone

---

### Week 2: Structured ingredients + weekly plan → `v0.4`

**Goal:** Recipes have real ingredients, and we can pick the recipes for a week.

- [ ] Ingredient editor on the recipe form: quantity, unit, ingredient, note, optional flag, reorder
- [ ] Ingredient **autocomplete** from the `ingredients` table (D2)
- [ ] **Create a new ingredient inline** if it doesn't exist (D3), including its category
- [ ] Simple ingredients page: list, rename, set category, merge duplicates (e.g. "onions" → "onion")
- [ ] Seed recipes updated with structured ingredients
- [ ] "This week" page: defaults to the current Monday, multi-select recipes
- [ ] Previous / next week navigation; past weeks are kept

**Done when:**
- Every seed recipe has structured ingredients
- A new ingredient can be created from the recipe form without leaving it
- Picking 4 recipes, closing the app and reopening it keeps the selection

---

### Week 3: Grocery list + share → `v1.0` 🎉 MVP

**Goal:** Generate the week's list, remove what we have, send it on WhatsApp.

- [ ] "Generate list" builds `grocery_items` from the week's recipes (§6), grouped by ingredient
- [ ] Amounts shown as written; mismatched units shown side by side (D4)
- [ ] Step 1, "What do I have?": checklist, tick = `have_it`
- [ ] Step 2, "Final list": missing items only, grouped by category
- [ ] Add / remove manual items (e.g. "paper towels")
- [ ] Regenerate with a confirmation warning
- [ ] Text export in the §7 format
- [ ] **Copy** button + **Share** button (`navigator.share`)
- [ ] HTTPS through Tailscale (or Caddy); document the setup in this README

**Done when:**
- A 4-recipe week gives a correct list with no duplicate ingredients
- Editing a recipe afterwards does **not** change the saved list (D5)
- Next week's list is sent on WhatsApp from a phone

---

### Week 4: Usability → `v1.1`

**Goal:** Nicer to use day to day.

- [ ] Tags on recipes (e.g. quick, vegetarian, batch-cook) + filter by tag
- [ ] Recipe photo upload, stored in `/data/uploads`
- [ ] "Last made" date, set automatically when a week is finalized
- [ ] PWA: manifest + icon so it can be added to the phone home screen
- [ ] Mobile layout polish pass

**Done when:** the app is on both home screens and finding a recipe takes a couple of taps.

---

### Week 5: Reliability → `v1.2`

**Goal:** Don't lose data, and less tapping each week.

- [ ] Nightly SQLite backup (sidecar container with cron, or Litestream), keep the last N copies
- [ ] Pantry **staples**: ingredients flagged `is_staple` default to "have it"
- [ ] **Shopping mode**: tick items off as `bought` in the store
- [ ] Restore procedure documented in this README

**Done when:** deleting `recipes.db` and restoring from a backup brings everything back.

---

## 10. Backlog

In priority order. After v1.2 we take roughly one item per week.

| # | Item | Notes |
|---|---|---|
| B1 | **Import recipe from URL** | Many recipe sites publish schema.org `Recipe` JSON-LD. Pre-fill title, instructions, and ingredients for review. |
| B2 | **Scale by servings** | Multiply numeric quantities per week (e.g. ×2). Non-numeric amounts stay as written. |
| B3 | **Favorites & "recently made"** | Quick picks on the "This week" page |
| B4 | **Unit standardization** | Revisit D4: a list of standard units, optional conversion for common pairs (g↔kg, ml↔l) |
| B5 | **Export / import all data as JSON** | Portable backup, easy migration |
| B6 | **Store aisle order** | Custom category order to match our grocery store |
| B7 | **Plan by day** | Assign recipes to specific days of the week |
| B8 | **Recipe notes / ratings** | "Use less salt next time", ★ rating |

New ideas go **here**, not into the current sprint.

---

## 11. Working agreement

- **Weekly session (~3h):** about 1h building with Claude Code, about 2h testing on a phone, fixing, and entering recipe data.
- **Start of each session:** open this README, take the next unchecked items in the current week.
- **Scope over schedule:** if time runs out, move unchecked items to the next week rather than rushing.
- **Feedback in batches:** collect problems while testing and fix them together.
- **Releases:** tag `v0.x` / `v1.x` in git at the end of each week.
- **Definition of done (every item):**
  1. Works in Docker (`docker compose up --build`)
  2. Works on a phone screen
  3. Data survives a container restart

---

## 12. Out of scope (for now)

- User accounts, login, permissions
- Unit conversion (see B4)
- Nutrition / calorie tracking
- Public internet hosting
- Native mobile apps (the PWA covers this)

