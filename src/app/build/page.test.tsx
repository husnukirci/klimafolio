import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import type { ProjectWithScore } from "@/server/queries";
import { useDraftStore } from "@/state/draftStore";
import { QueryProvider } from "@/ui/QueryProvider.client";
import BuildPage from "./page";

const emptyList = { items: [], total: 0, page: 1, pageSize: 24 };
vi.stubGlobal(
  "fetch",
  vi.fn(async () => Response.json(emptyList)),
);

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

beforeEach(() => {
  useDraftStore.getState().reset();
});

test("build page renders aggregates and a failing check from a preloaded draft", () => {
  // 10 t × €100/t = €1,000 against a €500 budget: the budget check must fail
  useDraftStore.getState().addProject(fixture);
  useDraftStore.getState().setTonnes(fixture.id, 10);
  useDraftStore.getState().setTarget({ budgetCents: 500_00 });

  render(
    <QueryProvider>
      <BuildPage />
    </QueryProvider>,
  );

  expect(
    screen.getByLabelText("Tonnes for Fixture Biochar Works"),
  ).toBeDefined();
  expect(screen.getByText("10 t")).toBeDefined();
  // total cost stat, per-row cost, and the aria-live summary all carry it
  expect(
    screen.getAllByText("€1,000.00", { exact: false }).length,
  ).toBeGreaterThanOrEqual(2);
  expect(
    screen.getByText("Total cost exceeds the budget by 100%."),
  ).toBeDefined();
});
