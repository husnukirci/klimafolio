import { and, eq, gte, ilike, inArray, lte, or, type SQL } from "drizzle-orm";

import { getDb } from "../db/client";
import { rowToProject } from "../db/mappers";
import { portfolioItems, portfolios, projects } from "../db/schema";
import {
  type Driver,
  type Method,
  type Pathway,
  type PortfolioData,
  type Project,
  drivers,
  overallQuality,
  qualityBand,
} from "../domain";

export const PAGE_SIZE = 24;

export interface ProjectFilters {
  pathway?: Pathway;
  method?: Method;
  registry?: string;
  vintageMin?: number;
  vintageMax?: number;
  qualityMin?: number;
  priceMaxCents?: number;
  q?: string;
  sort: "quality" | "price" | "vintage";
  page: number;
}

export interface ProjectWithScore extends Project {
  quality: number;
  band: "strong" | "moderate" | "weak";
  topDriver: string;
}

export interface ProjectList {
  items: ProjectWithScore[];
  total: number;
  page: number;
  pageSize: number;
}

function withScore(project: Project): ProjectWithScore {
  const quality = overallQuality(project.sub);
  return {
    ...project,
    quality,
    band: qualityBand(quality),
    topDriver: drivers(project.sub)[0]?.text ?? "",
  };
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

const SORTS: Record<
  ProjectFilters["sort"],
  (a: ProjectWithScore, b: ProjectWithScore) => number
> = {
  quality: (a, b) => b.quality - a.quality || a.id.localeCompare(b.id),
  price: (a, b) =>
    a.priceCentsPerTonne - b.priceCentsPerTonne || a.id.localeCompare(b.id),
  vintage: (a, b) => b.vintage - a.vintage || a.id.localeCompare(b.id),
};

// SQL narrows on the indexed columns and ILIKE; the quality filter and all
// sorting happen in TS on the ~80-row result (ADR 7 records this scale choice —
// quality is computed by the domain module, never stored).
export async function listProjects(
  filters: ProjectFilters,
): Promise<ProjectList> {
  const conditions: SQL[] = [];
  if (filters.pathway) conditions.push(eq(projects.pathway, filters.pathway));
  if (filters.method) conditions.push(eq(projects.method, filters.method));
  if (filters.registry)
    conditions.push(eq(projects.registry, filters.registry));
  if (filters.vintageMin !== undefined)
    conditions.push(gte(projects.vintage, filters.vintageMin));
  if (filters.vintageMax !== undefined)
    conditions.push(lte(projects.vintage, filters.vintageMax));
  if (filters.priceMaxCents !== undefined)
    conditions.push(lte(projects.priceCentsPerTonne, filters.priceMaxCents));
  if (filters.q) {
    const pattern = `%${escapeLike(filters.q)}%`;
    const textMatch = or(
      ilike(projects.name, pattern),
      ilike(projects.country, pattern),
      ilike(projects.method, pattern),
    );
    if (textMatch) conditions.push(textMatch);
  }

  const rows = await getDb()
    .select()
    .from(projects)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const scored = rows.map((row) => withScore(rowToProject(row)));
  const filtered =
    filters.qualityMin !== undefined
      ? scored.filter((p) => p.quality >= (filters.qualityMin ?? 0))
      : scored;
  filtered.sort(SORTS[filters.sort]);

  const page = Math.max(1, filters.page);
  return {
    items: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: filtered.length,
    page,
    pageSize: PAGE_SIZE,
  };
}

/** Distinct registry labels, for the catalog's registry filter options. */
export async function listRegistries(): Promise<string[]> {
  const rows = await getDb()
    .selectDistinct({ registry: projects.registry })
    .from(projects)
    .orderBy(projects.registry);
  return rows.map((r) => r.registry);
}

export async function getProject(
  id: string,
): Promise<(ProjectWithScore & { drivers: Driver[] }) | null> {
  const row = await getDb().select().from(projects).where(eq(projects.id, id));
  if (!row[0]) return null;
  const project = rowToProject(row[0]);
  return { ...withScore(project), drivers: drivers(project.sub) };
}

export class UnknownProjectError extends Error {
  constructor(ids: string[]) {
    super(`unknown projectId: ${ids.join(", ")}`);
    this.name = "UnknownProjectError";
  }
}

// Checked explicitly (not left to the FK constraint) so the API can answer
// 400 with the offending ids instead of a bare 500.
async function assertProjectsExist(
  allocations: PortfolioData["allocations"],
): Promise<void> {
  const ids = allocations.map((a) => a.projectId);
  const rows = await getDb()
    .select({ id: projects.id })
    .from(projects)
    .where(inArray(projects.id, ids));
  const known = new Set(rows.map((r) => r.id));
  const missing = ids.filter((id) => !known.has(id));
  if (missing.length > 0) throw new UnknownProjectError(missing);
}

function newSlug(): string {
  const hex = crypto.randomUUID().replaceAll("-", "");
  return BigInt(`0x${hex}`).toString(36).slice(0, 12);
}

export async function createPortfolio(
  data: PortfolioData,
): Promise<{ slug: string }> {
  await assertProjectsExist(data.allocations);
  const slug = newSlug();
  await getDb().transaction(async (tx) => {
    const inserted = await tx
      .insert(portfolios)
      .values({ slug, name: data.name, target: data.target })
      .returning({ id: portfolios.id });
    const portfolio = inserted[0];
    if (!portfolio) throw new Error("portfolio insert returned no row");
    if (data.allocations.length > 0) {
      await tx.insert(portfolioItems).values(
        data.allocations.map((a) => ({
          portfolioId: portfolio.id,
          projectId: a.projectId,
          tonnes: a.tonnes,
        })),
      );
    }
  });
  return { slug };
}

export async function getPortfolio(
  slug: string,
): Promise<
  (PortfolioData & { slug: string; projects: ProjectWithScore[] }) | null
> {
  const found = await getDb()
    .select()
    .from(portfolios)
    .where(eq(portfolios.slug, slug));
  const portfolio = found[0];
  if (!portfolio) return null;

  const items = await getDb()
    .select({
      projectId: portfolioItems.projectId,
      tonnes: portfolioItems.tonnes,
      project: projects,
    })
    .from(portfolioItems)
    .innerJoin(projects, eq(portfolioItems.projectId, projects.id))
    .where(eq(portfolioItems.portfolioId, portfolio.id));

  return {
    slug: portfolio.slug,
    name: portfolio.name,
    target: portfolio.target,
    allocations: items.map((i) => ({
      projectId: i.projectId,
      tonnes: i.tonnes,
    })),
    projects: items.map((i) => withScore(rowToProject(i.project))),
  };
}

export async function updatePortfolio(
  slug: string,
  data: PortfolioData,
): Promise<boolean> {
  await assertProjectsExist(data.allocations);
  return getDb().transaction(async (tx) => {
    const updated = await tx
      .update(portfolios)
      .set({ name: data.name, target: data.target, updatedAt: new Date() })
      .where(eq(portfolios.slug, slug))
      .returning({ id: portfolios.id });
    const portfolio = updated[0];
    if (!portfolio) return false;

    await tx
      .delete(portfolioItems)
      .where(eq(portfolioItems.portfolioId, portfolio.id));
    if (data.allocations.length > 0) {
      await tx.insert(portfolioItems).values(
        data.allocations.map((a) => ({
          portfolioId: portfolio.id,
          projectId: a.projectId,
          tonnes: a.tonnes,
        })),
      );
    }
    return true;
  });
}
