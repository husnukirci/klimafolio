import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import type { ProjectWithScore } from "@/server/queries";
import CatalogPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

function fixture(overrides: Partial<ProjectWithScore>): ProjectWithScore {
  return {
    id: "prj-t01",
    name: "Fixture Project",
    pathway: "removal",
    method: "biochar",
    registry: "Testwood Registry",
    country: "Norway",
    vintage: 2025,
    priceCentsPerTonne: 12300,
    availableTonnes: 1000,
    sub: {
      additionality: 80,
      durability: 80,
      mrv: 80,
      coBenefits: 80,
      deliveryRisk: 20,
    },
    quality: 80,
    band: "strong",
    topDriver: "High additionality.",
    description: "A fixture.",
    ...overrides,
  };
}

const fixtures = [
  fixture({ id: "prj-t01", name: "Aurora Biochar Works", quality: 81 }),
  fixture({
    id: "prj-t02",
    name: "Tidal Kelp Sink",
    quality: 52,
    band: "weak",
  }),
];

vi.mock("@/server/queries", () => ({
  listProjects: vi.fn(async () => ({
    items: fixtures,
    total: 2,
    page: 1,
    pageSize: 24,
  })),
  listRegistries: vi.fn(async () => ["Testwood Registry"]),
}));

test("catalog page renders project names and quality badges", async () => {
  render(
    await CatalogPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve({}),
    } as PageProps<"/">),
  );
  expect(
    screen.getByRole("link", { name: "Aurora Biochar Works" }),
  ).toBeDefined();
  expect(screen.getByRole("link", { name: "Tidal Kelp Sink" })).toBeDefined();
  expect(screen.getByText("81")).toBeDefined();
  expect(screen.getByText("52")).toBeDefined();
  expect(screen.getByText("weak")).toBeDefined();
});
