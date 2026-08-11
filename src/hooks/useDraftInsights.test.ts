import { renderHook, act } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";

import type { ProjectWithScore } from "@/server/queries";
import { useDraftStore } from "@/state/draftStore";
import { useDraftInsights } from "./useDraftInsights";

function fixture(overrides: Partial<ProjectWithScore>): ProjectWithScore {
  return {
    id: "prj-t01",
    name: "Fixture Project",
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
    ...overrides,
  };
}

beforeEach(() => {
  useDraftStore.getState().reset();
});

test("empty draft yields zero aggregates and no checks", () => {
  const { result } = renderHook(() => useDraftInsights());
  expect(result.current.aggregates.totalTonnes).toBe(0);
  expect(result.current.checks).toEqual([]);
});

test("insights recompute from the draft and reflect the target", () => {
  const { result } = renderHook(() => useDraftInsights());

  act(() => {
    useDraftStore.getState().addProject(fixture({ id: "prj-a" }));
    useDraftStore.getState().setTonnes("prj-a", 10);
    // 10 t × €100/t = €1,000 total; budget of €500 must fail
    useDraftStore.getState().setTarget({ budgetCents: 500_00 });
  });

  expect(result.current.aggregates.totalTonnes).toBe(10);
  expect(result.current.aggregates.totalCostCents).toBe(100_000);
  const budget = result.current.checks.find((c) => c.id === "budget");
  expect(budget?.status).toBe("fail");
});
