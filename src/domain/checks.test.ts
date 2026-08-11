import { describe, expect, it } from "vitest";

import type { Project, TargetProfile } from "./types";
import { evaluatePortfolio } from "./checks";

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

const NO_TARGET: TargetProfile = {
  budgetCents: null,
  minRemovalShare: null,
  vintageMin: null,
  vintageMax: null,
  qualityFloor: null,
};

function findCheck(
  checks: ReturnType<typeof evaluatePortfolio>,
  id: string,
): ReturnType<typeof evaluatePortfolio>[number] | undefined {
  return checks.find((check) => check.id === id);
}

describe("evaluatePortfolio", () => {
  it("returns no checks for empty allocations", () => {
    const projects = { "p-alpha": makeProject({ id: "p-alpha" }) };
    const target: TargetProfile = { ...NO_TARGET, budgetCents: 100_000 };
    expect(evaluatePortfolio(projects, [], target)).toEqual([]);
  });

  describe("budget", () => {
    const projects = { "p-alpha": makeProject({ id: "p-alpha" }) };
    // 100t at 4500 c/t = 450_000 cents total cost
    const allocations = [{ projectId: "p-alpha", tonnes: 100 }];

    it("passes when cost is at or below 90% of budget", () => {
      const target = { ...NO_TARGET, budgetCents: 900_000 };
      expect(
        findCheck(evaluatePortfolio(projects, allocations, target), "budget"),
      ).toEqual({
        id: "budget",
        label: "Budget",
        status: "pass",
        message: "Total cost uses 50% of the budget.",
      });
    });

    it("warns when cost is over 90% of budget", () => {
      const target = { ...NO_TARGET, budgetCents: 460_000 };
      expect(
        findCheck(evaluatePortfolio(projects, allocations, target), "budget"),
      ).toEqual({
        id: "budget",
        label: "Budget",
        status: "warn",
        message: "Total cost uses 98% of the budget.",
      });
    });

    it("fails when cost exceeds budget", () => {
      const target = { ...NO_TARGET, budgetCents: 400_000 };
      expect(
        findCheck(evaluatePortfolio(projects, allocations, target), "budget"),
      ).toEqual({
        id: "budget",
        label: "Budget",
        status: "fail",
        message: "Total cost exceeds the budget by 13%.",
      });
    });

    it("never reports a 0% overshoot on tiny overruns", () => {
      // 450_000 over 449_000 is +0.22%; must surface as at least 1%
      const target = { ...NO_TARGET, budgetCents: 449_000 };
      expect(
        findCheck(evaluatePortfolio(projects, allocations, target), "budget"),
      ).toEqual({
        id: "budget",
        label: "Budget",
        status: "fail",
        message: "Total cost exceeds the budget by 1%.",
      });
    });

    it("is omitted when the target has no budget", () => {
      const checks = evaluatePortfolio(projects, allocations, NO_TARGET);
      expect(findCheck(checks, "budget")).toBeUndefined();
    });
  });

  describe("removal-share", () => {
    const projects = {
      "p-alpha": makeProject({ id: "p-alpha" }),
      "p-beta": makeProject({
        id: "p-beta",
        pathway: "avoidance",
        method: "cookstoves",
      }),
    };
    // 100t removal + 300t avoidance -> removal share 0.25
    const allocations = [
      { projectId: "p-alpha", tonnes: 100 },
      { projectId: "p-beta", tonnes: 300 },
    ];

    it("passes when removal share meets the minimum", () => {
      const target = { ...NO_TARGET, minRemovalShare: 0.2 };
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, target),
          "removal-share",
        ),
      ).toEqual({
        id: "removal-share",
        label: "Removal share",
        status: "pass",
        message: "Removal share 25% meets the 20% minimum.",
      });
    });

    it("fails when removal share is below the minimum", () => {
      const target = { ...NO_TARGET, minRemovalShare: 0.4 };
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, target),
          "removal-share",
        ),
      ).toEqual({
        id: "removal-share",
        label: "Removal share",
        status: "fail",
        message: "Removal share 25% is below the 40% minimum.",
      });
    });

    it("is omitted when the target has no minimum", () => {
      const checks = evaluatePortfolio(projects, allocations, NO_TARGET);
      expect(findCheck(checks, "removal-share")).toBeUndefined();
    });
  });

  describe("vintage-window", () => {
    const projects = {
      "p-alpha": makeProject({ id: "p-alpha" }), // vintage 2022
      "p-beta": makeProject({ id: "p-beta", vintage: 2015 }),
    };
    const allocations = [
      { projectId: "p-alpha", tonnes: 100 },
      { projectId: "p-beta", tonnes: 100 },
    ];

    it("passes when every allocated vintage is inside the window", () => {
      const target = { ...NO_TARGET, vintageMin: 2015, vintageMax: 2023 };
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, target),
          "vintage-window",
        ),
      ).toEqual({
        id: "vintage-window",
        label: "Vintage window",
        status: "pass",
        message: "All vintages within the window (2015–2023).",
      });
    });

    it("fails naming offenders outside the window", () => {
      const target = { ...NO_TARGET, vintageMin: 2019, vintageMax: 2023 };
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, target),
          "vintage-window",
        ),
      ).toEqual({
        id: "vintage-window",
        label: "Vintage window",
        status: "fail",
        message: "Vintages outside the window (2019–2023): p-beta (2015).",
      });
    });

    it("supports a lower bound alone", () => {
      const target = { ...NO_TARGET, vintageMin: 2016 };
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, target),
          "vintage-window",
        ),
      ).toEqual({
        id: "vintage-window",
        label: "Vintage window",
        status: "fail",
        message: "Vintages outside the window (from 2016): p-beta (2015).",
      });
    });

    it("is omitted when the target has no bounds", () => {
      const checks = evaluatePortfolio(projects, allocations, NO_TARGET);
      expect(findCheck(checks, "vintage-window")).toBeUndefined();
    });
  });

  describe("quality-floor", () => {
    const projects = {
      "p-alpha": makeProject({ id: "p-alpha" }), // quality 80
      "p-beta": makeProject({
        id: "p-beta",
        sub: {
          additionality: 60,
          durability: 60,
          mrv: 60,
          coBenefits: 60,
          deliveryRisk: 40, // quality 60
        },
      }),
    };
    // (100*80 + 300*60) / 400 -> weighted quality 65
    const allocations = [
      { projectId: "p-alpha", tonnes: 100 },
      { projectId: "p-beta", tonnes: 300 },
    ];

    it("passes when weighted quality clears the floor comfortably", () => {
      const target = { ...NO_TARGET, qualityFloor: 55 };
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, target),
          "quality-floor",
        ),
      ).toEqual({
        id: "quality-floor",
        label: "Quality floor",
        status: "pass",
        message: "Weighted quality 65 clears the floor of 55.",
      });
    });

    it("warns when weighted quality is within 3 points above the floor", () => {
      const target = { ...NO_TARGET, qualityFloor: 63 };
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, target),
          "quality-floor",
        ),
      ).toEqual({
        id: "quality-floor",
        label: "Quality floor",
        status: "warn",
        message: "Weighted quality 65 is within 3 points of the floor of 63.",
      });
    });

    it("fails when weighted quality is below the floor", () => {
      const target = { ...NO_TARGET, qualityFloor: 70 };
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, target),
          "quality-floor",
        ),
      ).toEqual({
        id: "quality-floor",
        label: "Quality floor",
        status: "fail",
        message: "Weighted quality 65 is below the floor of 70.",
      });
    });

    it("is omitted when the target has no floor", () => {
      const checks = evaluatePortfolio(projects, allocations, NO_TARGET);
      expect(findCheck(checks, "quality-floor")).toBeUndefined();
    });
  });

  describe("project-concentration", () => {
    const projects = {
      "p-alpha": makeProject({ id: "p-alpha" }),
      "p-beta": makeProject({ id: "p-beta" }),
    };

    it("warns when one project exceeds half the tonnage", () => {
      const allocations = [
        { projectId: "p-alpha", tonnes: 100 },
        { projectId: "p-beta", tonnes: 300 },
      ];
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, NO_TARGET),
          "project-concentration",
        ),
      ).toEqual({
        id: "project-concentration",
        label: "Concentration",
        status: "warn",
        message: "Project p-beta accounts for 75% of tonnage.",
      });
    });

    it("passes at exactly half", () => {
      const allocations = [
        { projectId: "p-alpha", tonnes: 200 },
        { projectId: "p-beta", tonnes: 200 },
      ];
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, NO_TARGET),
          "project-concentration",
        ),
      ).toEqual({
        id: "project-concentration",
        label: "Concentration",
        status: "pass",
        message: "No single project exceeds 50% of tonnage.",
      });
    });
  });

  describe("availability", () => {
    const projects = {
      "p-alpha": makeProject({ id: "p-alpha", availableTonnes: 1000 }),
      "p-beta": makeProject({ id: "p-beta", availableTonnes: 500 }),
    };

    it("passes when every allocation fits available tonnage", () => {
      const allocations = [
        { projectId: "p-alpha", tonnes: 1000 },
        { projectId: "p-beta", tonnes: 100 },
      ];
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, NO_TARGET),
          "availability",
        ),
      ).toEqual({
        id: "availability",
        label: "Availability",
        status: "pass",
        message: "All allocations within available tonnage.",
      });
    });

    it("fails naming allocations that exceed availability", () => {
      const allocations = [
        { projectId: "p-alpha", tonnes: 1200 },
        { projectId: "p-beta", tonnes: 100 },
      ];
      expect(
        findCheck(
          evaluatePortfolio(projects, allocations, NO_TARGET),
          "availability",
        ),
      ).toEqual({
        id: "availability",
        label: "Availability",
        status: "fail",
        message: "Allocations exceed availability: p-alpha (1200t of 1000t).",
      });
    });
  });

  it("always includes concentration and availability when tonnage exists", () => {
    const projects = { "p-alpha": makeProject({ id: "p-alpha" }) };
    const allocations = [{ projectId: "p-alpha", tonnes: 100 }];
    const checks = evaluatePortfolio(projects, allocations, NO_TARGET);
    expect(checks.map((check) => check.id)).toEqual([
      "project-concentration",
      "availability",
    ]);
  });
});
