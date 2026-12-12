import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// Reusable column definition. SQLite has no timestamp type, so we store
// seconds since 1970 as an integer and let Drizzle convert to/from Date.
const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

// Allowed values, defined once and reused for both the DB column and the TS type.
export const INGREDIENT_CATEGORIES = [
  "produce",
  "dairy",
  "meat",
  "pantry",
  "frozen",
  "other",
] as const;
export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];

export const recipes = sqliteTable("recipes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description"),
  instructions: text("instructions"), // markdown
  videoUrl: text("video_url"),
  sourceUrl: text("source_url"),
  servings: integer("servings"),
  imagePath: text("image_path"), // week 4
  tags: text("tags"), // week 4
  lastMadeAt: text("last_made_at"), // "YYYY-MM-DD", week 4
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date()),
});

export const ingredients = sqliteTable(
  "ingredients",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    category: text("category", { enum: INGREDIENT_CATEGORIES }),
    isStaple: integer("is_staple", { mode: "boolean" })
      .notNull()
      .default(false), // week 5
    createdAt: createdAt(),
  },
  (t) => [
    // "Onion" and "onion" must be the same ingredient (D2).
    uniqueIndex("ingredients_name_unique").on(sql`lower(${t.name})`),
  ],
);

export const recipeIngredients = sqliteTable(
  "recipe_ingredients",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    recipeId: integer("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    // No cascade: an ingredient in use cannot be deleted (merge it instead).
    ingredientId: integer("ingredient_id")
      .notNull()
      .references(() => ingredients.id),
    quantity: text("quantity"), // text on purpose: "1/2", "a pinch" (D4)
    unit: text("unit"),
    note: text("note"),
    isOptional: integer("is_optional", { mode: "boolean" })
      .notNull()
      .default(false),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("recipe_ingredients_recipe_idx").on(t.recipeId)],
);

export const weekPlans = sqliteTable("week_plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  weekStart: text("week_start").notNull().unique(), // Monday, "YYYY-MM-DD" (D6)
  status: text("status", { enum: ["draft", "finalized"] })
    .notNull()
    .default("draft"),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const weekPlanRecipes = sqliteTable(
  "week_plan_recipes",
  {
    weekPlanId: integer("week_plan_id")
      .notNull()
      .references(() => weekPlans.id, { onDelete: "cascade" }),
    recipeId: integer("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.weekPlanId, t.recipeId] })],
);

export const groceryItems = sqliteTable(
  "grocery_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    weekPlanId: integer("week_plan_id")
      .notNull()
      .references(() => weekPlans.id, { onDelete: "cascade" }),
    // null for manual items; set to null if the ingredient is ever deleted.
    ingredientId: integer("ingredient_id").references(() => ingredients.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(), // copied so history survives renames (D5)
    category: text("category"),
    amounts: text("amounts").notNull(), // "300 ml (Curry) + 2 cups (Pancakes)"
    source: text("source", { enum: ["recipe", "manual"] }).notNull(),
    haveIt: integer("have_it", { mode: "boolean" }).notNull().default(false),
    bought: integer("bought", { mode: "boolean" }).notNull().default(false), // week 5
    position: integer("position").notNull().default(0),
  },
  (t) => [index("grocery_items_week_idx").on(t.weekPlanId)],
);

// Row types inferred from the tables, so code never hand-writes them.
export type Recipe = typeof recipes.$inferSelect;
export type NewRecipe = typeof recipes.$inferInsert;
export type Ingredient = typeof ingredients.$inferSelect;
export type NewIngredient = typeof ingredients.$inferInsert;
export type RecipeIngredient = typeof recipeIngredients.$inferSelect;
export type WeekPlan = typeof weekPlans.$inferSelect;
export type GroceryItem = typeof groceryItems.$inferSelect;
