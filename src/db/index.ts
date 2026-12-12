import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

// DATABASE_URL looks like "file:/data/recipes.db" (see docker-compose).
// In local dev it falls back to ./data/recipes.db.
const url = process.env.DATABASE_URL ?? "file:./data/recipes.db";
const path = url.replace(/^file:/, "");

mkdirSync(dirname(path), { recursive: true });

const sqlite = new Database(path);
sqlite.pragma("journal_mode = WAL"); // safer, faster writes
sqlite.pragma("foreign_keys = ON"); // SQLite ignores FKs unless asked

export const db = drizzle(sqlite, { schema });
