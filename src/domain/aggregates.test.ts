import { describe, expect, it } from "vitest";

import type { Allocation, Project } from "./types";
import { allocationCostCents, portfolioAggregates } from "./aggregates";
import { DomainError } from "./errors";

function makeProject(overrides: Partial<Project> & { id: string }): Project {
  return {
    name: `Project ${overrides.id}`,
    pathway: "removal",
    method: "biochar",
    registry: "Verdanta Standard",
    country: "DE",
    vintage: 2022,
    priceCentsPerTonne: 4500,
    availableTonnes: 1000,
    sub: {
      additionality: 80,
      durability: 80,
      mrv: 80,
      coBenefits: 80,
      deliveryRisk: 20, // overall quality 80
    },
    description: "Synthetic fixture project.",
    ...overrides,
  };
}

describe("portfolioAggregates", () => {
  it("returns zeros and nulls for empty allocations", () => {
    const projects = { "p-alpha": makeProject({ id: "p-alpha" }) };
    expect(portfolioAggregates(projects, [])).toEqual({
      totalTonnes: 0,
      totalCostCents: 0,
      blendedPriceCentsPerTonne: null,
      weightedQuality: null,
      removalShare: null,
      pathwayShares: {},
      methodShares: {},
      vintageRange: null,
      largestProjectShare: null,
    });
  });

  it("aggregates a single project", () => {
    const projects = { "p-alpha": makeProject({ id: "p-alpha" }) };
    expect(
      portfolioAggregates(projects, [{ projectId: "p-alpha", tonnes: 100 }]),
    ).toEqual({
      totalTonnes: 100,
      totalCostCents: 450_000,
      blendedPriceCentsPerTonne: 4500,
      weightedQuality: 80,
      removalShare: 1,
      pathwayShares: { removal: 1 },
      methodShares: { biochar: 1 },
      vintageRange: { min: 2022, max: 2022 },
      largestProjectShare: { projectId: "p-alpha", share: 1 },
    });
  });

  it("aggregates mixed pathways to hand-computed values", () => {
    const projects = {
      "p-alpha": makeProject({ id: "p-alpha" }),
      "p-beta": makeProject({
        id: "p-beta",
        pathway: "avoidance",
        method: "cookstoves",
        vintage: 2019,
        priceCentsPerTonne: 1500,
        sub: {
          additionality: 60,
          durability: 60,
          mrv: 60,
          coBenefits: 60,
          deliveryRisk: 40, // overall quality 60
        },
      }),
    };
    const allocations = [
      { projectId: "p-alpha", tonnes: 100 },
      { projectId: "p-beta", tonnes: 300 },
    ];
    expect(portfolioAggregates(projects, allocations)).toEqual({
      totalTonnes: 400,
      // 100*4500 + 300*1500 = 450000 + 450000
      totalCostCents: 900_000,
      blendedPriceCentsPerTonne: 2250,
      // (100*80 + 300*60) / 400 = 65
      weightedQuality: 65,
      removalShare: 0.25,
      pathwayShares: { removal: 0.25, avoidance: 0.75 },
      methodShares: { biochar: 0.25, cookstoves: 0.75 },
      vintageRange: { min: 2019, max: 2022 },
      largestProjectShare: { projectId: "p-beta", share: 0.75 },
    });
  });

  it("rounds blended price to the nearest cent", () => {
    const projects = {
      "p-alpha": makeProject({ id: "p-alpha", priceCentsPerTonne: 100 }),
      "p-beta": makeProject({ id: "p-beta", priceCentsPerTonne: 101 }),
    };
    const allocations = [
      { projectId: "p-alpha", tonnes: 1 },
      { projectId: "p-beta", tonnes: 2 },
    ];
    // (1*100 + 2*101) / 3 = 100.666... -> 101
    expect(
      portfolioAggregates(projects, allocations).blendedPriceCentsPerTonne,
    ).toBe(101);
  });

  it("throws a DomainError naming an unknown project id", () => {
    const projects = { "p-alpha": makeProject({ id: "p-alpha" }) };
    const allocations = [{ projectId: "p-ghost", tonnes: 10 }];
    expect(() => portfolioAggregates(projects, allocations)).toThrowError(
      DomainError,
    );
    expect(() => portfolioAggregates(projects, allocations)).toThrowError(
      /p-ghost/,
    );
  });

  it("does not mutate its inputs", () => {
    const alpha = makeProject({ id: "p-alpha" });
    const projects = Object.freeze({ "p-alpha": alpha });
    Object.freeze(alpha);
    Object.freeze(alpha.sub);
    const allocations: Allocation[] = [{ projectId: "p-alpha", tonnes: 50 }];
    Object.freeze(allocations[0]);
    Object.freeze(allocations);

    // frozen inputs throw on any mutation attempt in strict mode
    expect(() => portfolioAggregates(projects, allocations)).not.toThrow();
  });
});

describe("allocationCostCents", () => {
  it("prices a single allocation in integer cents", () => {
    const project = makeProject({ id: "p-alpha", priceCentsPerTonne: 4500 });
    expect(allocationCostCents(project, 12)).toBe(54_000);
  });
});
