// @vitest-environment node
// Pragmatic tests against the local Postgres (docker-compose / CI service
// container), assuming `npm run db:setup` has seeded the catalog.
import { inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { getDb, getPool } from "../db/client";
import { portfolios } from "../db/schema";
import { overallQuality } from "../domain";
import type { PortfolioData } from "../domain";
import {
  PAGE_SIZE,
  createPortfolio,
  getPortfolio,
  getProject,
  listProjects,
  listRegistries,
  updatePortfolio,
} from "./queries";

const createdSlugs: string[] = [];

afterAll(async () => {
  if (createdSlugs.length > 0) {
    await getDb()
      .delete(portfolios)
      .where(inArray(portfolios.slug, createdSlugs));
  }
  await getPool().end();
});

const baseFilters = { sort: "quality", page: 1 } as const;

describe("listProjects", () => {
  it("returns the first page of the full catalog without filters", async () => {
    const result = await listProjects({ ...baseFilters });
    expect(result.total).toBe(80);
    expect(result.items).toHaveLength(PAGE_SIZE);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(PAGE_SIZE);
  });

  it("applies combined SQL-side filters", async () => {
    const result = await listProjects({
      ...baseFilters,
      pathway: "removal",
      method: "dac",
      vintageMin: 2023,
      priceMaxCents: 55000,
    });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.pathway).toBe("removal");
      expect(item.method).toBe("dac");
      expect(item.vintage).toBeGreaterThanOrEqual(2023);
      expect(item.priceCentsPerTonne).toBeLessThanOrEqual(55000);
    }
  });

  it("matches free text against name, country, and method via ILIKE", async () => {
    const result = await listProjects({ ...baseFilters, q: "cookstove" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.method).toBe("cookstoves");
    }
  });

  it("filters on computed quality and scores exactly like the domain module", async () => {
    const result = await listProjects({ ...baseFilters, qualityMin: 70 });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.quality).toBeGreaterThanOrEqual(70);
      expect(item.quality).toBe(overallQuality(item.sub));
    }
  });

  it("sorts by quality descending, price ascending, vintage descending", async () => {
    // non-null assertions below: index access is bounded by the loop condition
    const byQuality = (await listProjects({ ...baseFilters })).items;
    for (let i = 1; i < byQuality.length; i++) {
      expect(byQuality[i - 1]!.quality).toBeGreaterThanOrEqual(
        byQuality[i]!.quality,
      );
    }
    const byPrice = (await listProjects({ ...baseFilters, sort: "price" }))
      .items;
    for (let i = 1; i < byPrice.length; i++) {
      expect(byPrice[i - 1]!.priceCentsPerTonne).toBeLessThanOrEqual(
        byPrice[i]!.priceCentsPerTonne,
      );
    }
    const byVintage = (await listProjects({ ...baseFilters, sort: "vintage" }))
      .items;
    for (let i = 1; i < byVintage.length; i++) {
      expect(byVintage[i - 1]!.vintage).toBeGreaterThanOrEqual(
        byVintage[i]!.vintage,
      );
    }
  });

  it("paginates with a fixed page size", async () => {
    const lastPage = await listProjects({ ...baseFilters, page: 4 });
    expect(lastPage.items).toHaveLength(80 - 3 * PAGE_SIZE);
    const beyond = await listProjects({ ...baseFilters, page: 5 });
    expect(beyond.items).toHaveLength(0);
    expect(beyond.total).toBe(80);
  });
});

describe("listRegistries", () => {
  it("returns the distinct registry labels sorted alphabetically", async () => {
    const registries = await listRegistries();
    expect(registries.length).toBeGreaterThan(0);
    expect(registries).toEqual([...new Set(registries)].sort());
  });
});

describe("getProject", () => {
  it("returns a scored project with drivers for a known id", async () => {
    const project = await getProject("prj-001");
    // non-null assertions below are safe: the toBeNull expectation guards them
    expect(project).not.toBeNull();
    expect(project!.id).toBe("prj-001");
    expect(project!.quality).toBe(overallQuality(project!.sub));
    expect(Array.isArray(project!.drivers)).toBe(true);
  });

  it("returns null for an unknown id", async () => {
    expect(await getProject("prj-999")).toBeNull();
  });
});

describe("portfolio round-trip", () => {
  const data: PortfolioData = {
    name: "Test mix",
    target: {
      budgetCents: 5_000_000,
      minRemovalShare: 0.5,
      vintageMin: 2020,
      vintageMax: 2026,
      qualityFloor: 60,
    },
    allocations: [
      { projectId: "prj-001", tonnes: 100 },
      { projectId: "prj-020", tonnes: 50 },
    ],
  };

  it("creates, reads, and updates a portfolio by slug", async () => {
    const { slug } = await createPortfolio(data);
    createdSlugs.push(slug);
    expect(slug).toMatch(/^[0-9a-z]{12}$/);

    const loaded = await getPortfolio(slug);
    // non-null assertions below are safe: the toBeNull expectation guards them
    expect(loaded).not.toBeNull();
    expect(loaded!.name).toBe(data.name);
    expect(loaded!.target).toEqual(data.target);
    expect(loaded!.allocations).toHaveLength(2);
    expect(loaded!.projects.map((p) => p.id).sort()).toEqual([
      "prj-001",
      "prj-020",
    ]);

    const ok = await updatePortfolio(slug, {
      ...data,
      name: "Renamed mix",
      allocations: [{ projectId: "prj-002", tonnes: 25 }],
    });
    expect(ok).toBe(true);

    const reloaded = await getPortfolio(slug);
    expect(reloaded!.name).toBe("Renamed mix");
    expect(reloaded!.allocations).toEqual([
      { projectId: "prj-002", tonnes: 25 },
    ]);
  });

  it("returns null / false for an unknown slug", async () => {
    expect(await getPortfolio("nosuchslug00")).toBeNull();
    expect(await updatePortfolio("nosuchslug00", data)).toBe(false);
  });
});
