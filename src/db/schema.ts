import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import type { Method, Pathway, TargetProfile } from "../domain";

export const projects = pgTable(
  "projects",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    pathway: text("pathway").$type<Pathway>().notNull(),
    method: text("method").$type<Method>().notNull(),
    registry: text("registry").notNull(),
    country: text("country").notNull(),
    vintage: integer("vintage").notNull(),
    priceCentsPerTonne: integer("price_cents_per_tonne").notNull(),
    availableTonnes: integer("available_tonnes").notNull(),
    subAdditionality: integer("sub_additionality").notNull(),
    subDurability: integer("sub_durability").notNull(),
    subMrv: integer("sub_mrv").notNull(),
    subCoBenefits: integer("sub_co_benefits").notNull(),
    subDeliveryRisk: integer("sub_delivery_risk").notNull(),
    description: text("description").notNull(),
  },
  (table) => [
    index("projects_pathway_idx").on(table.pathway),
    index("projects_vintage_idx").on(table.vintage),
    index("projects_price_cents_per_tonne_idx").on(table.priceCentsPerTonne),
  ],
);

export const portfolios = pgTable("portfolios", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  target: jsonb("target").$type<TargetProfile>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const portfolioItems = pgTable(
  "portfolio_items",
  {
    portfolioId: uuid("portfolio_id")
      .notNull()
      .references(() => portfolios.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id),
    tonnes: integer("tonnes").notNull(),
  },
  (table) => [primaryKey({ columns: [table.portfolioId, table.projectId] })],
);

export type ProjectRow = typeof projects.$inferSelect;
export type NewProjectRow = typeof projects.$inferInsert;
export type PortfolioRow = typeof portfolios.$inferSelect;
export type PortfolioItemRow = typeof portfolioItems.$inferSelect;
