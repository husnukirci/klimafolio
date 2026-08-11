import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import type { ProjectWithScore } from "@/server/queries";
import { QueryProvider } from "@/ui/QueryProvider.client";
import SharedPortfolioPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const fixture: ProjectWithScore = {
  id: "prj-t01",
  name: "Fixture Biochar Works",
  pathway: "removal",
  method: "biochar",
  registry: "Testwood Registry",
  country: "Norway",
  vintage: 2025,
  priceCentsPerTonne: 10_000,
  availableTonnes: 500,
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
};

vi.mock("@/server/queries", () => ({
  getPortfolio: vi.fn(async () => ({
    slug: "abc123xyz",
    name: "Saved mix",
    // 10 t × €100/t = €1,000 against a €500 budget: the budget check fails,
    // with the same message the builder computes for the same data
    target: {
      budgetCents: 500_00,
      minRemovalShare: null,
      vintageMin: null,
      vintageMax: null,
      qualityFloor: null,
    },
    allocations: [{ projectId: "prj-t01", tonnes: 10 }],
    projects: [fixture],
  })),
}));

test("shared portfolio page renders read-only with server-computed checks", async () => {
  render(
    <QueryProvider>
      {await SharedPortfolioPage({
        params: Promise.resolve({ slug: "abc123xyz" }),
      } as PageProps<"/p/[slug]">)}
    </QueryProvider>,
  );

  expect(screen.getByRole("heading", { name: "Saved mix" })).toBeDefined();
  // total tonnes in the aggregate header and the allocation row both carry it
  expect(screen.getAllByText("10 t").length).toBeGreaterThanOrEqual(2);
  expect(screen.getAllByText("€1,000.00").length).toBeGreaterThanOrEqual(1);
  expect(
    screen.getByText("Total cost exceeds the budget by 100%."),
  ).toBeDefined();
  expect(
    screen.getByRole("button", { name: "Duplicate to edit" }),
  ).toBeDefined();
  // read-only: no editable fields anywhere on the page
  expect(document.querySelectorAll("input, select, textarea")).toHaveLength(0);
});
