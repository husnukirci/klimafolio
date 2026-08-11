import { portfolioAggregates } from "./aggregates";
import type { Allocation, Project, TargetProfile } from "./types";

export type CheckId =
  | "budget"
  | "removal-share"
  | "vintage-window"
  | "quality-floor"
  | "project-concentration"
  | "availability";

export type CheckStatus = "pass" | "warn" | "fail";

export interface Check {
  id: CheckId;
  label: string;
  status: CheckStatus;
  message: string;
}

const pct = (fraction: number): number => Math.round(fraction * 100);

function budgetCheck(totalCostCents: number, budgetCents: number): Check {
  const used = totalCostCents / budgetCents;
  if (used > 1) {
    // ceil so a genuine overrun never reads as "by 0%"
    const overshoot = Math.ceil((used - 1) * 100);
    return {
      id: "budget",
      label: "Budget",
      status: "fail",
      message: `Total cost exceeds the budget by ${overshoot}%.`,
    };
  }
  return {
    id: "budget",
    label: "Budget",
    status: used > 0.9 ? "warn" : "pass",
    message: `Total cost uses ${pct(used)}% of the budget.`,
  };
}

function removalShareCheck(removalShare: number, minimum: number): Check {
  const status = removalShare < minimum ? "fail" : "pass";
  const relation = status === "fail" ? "is below" : "meets";
  return {
    id: "removal-share",
    label: "Removal share",
    status,
    message: `Removal share ${pct(removalShare)}% ${relation} the ${pct(minimum)}% minimum.`,
  };
}

function windowLabel(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `${min}–${max}`;
  if (min !== null) return `from ${min}`;
  return `until ${max}`;
}

function vintageWindowCheck(
  projects: Record<string, Project>,
  allocations: Allocation[],
  min: number | null,
  max: number | null,
): Check {
  const seen = new Set<string>();
  const offenders: string[] = [];
  for (const { projectId } of allocations) {
    const project = projects[projectId];
    if (project === undefined || seen.has(projectId)) continue;
    seen.add(projectId);
    const outside =
      (min !== null && project.vintage < min) ||
      (max !== null && project.vintage > max);
    if (outside) offenders.push(`${projectId} (${project.vintage})`);
  }
  const window = windowLabel(min, max);
  if (offenders.length > 0) {
    return {
      id: "vintage-window",
      label: "Vintage window",
      status: "fail",
      message: `Vintages outside the window (${window}): ${offenders.join(", ")}.`,
    };
  }
  return {
    id: "vintage-window",
    label: "Vintage window",
    status: "pass",
    message: `All vintages within the window (${window}).`,
  };
}

function qualityFloorCheck(weightedQuality: number, floor: number): Check {
  if (weightedQuality < floor) {
    return {
      id: "quality-floor",
      label: "Quality floor",
      status: "fail",
      message: `Weighted quality ${weightedQuality} is below the floor of ${floor}.`,
    };
  }
  if (weightedQuality - floor <= 3) {
    return {
      id: "quality-floor",
      label: "Quality floor",
      status: "warn",
      message: `Weighted quality ${weightedQuality} is within 3 points of the floor of ${floor}.`,
    };
  }
  return {
    id: "quality-floor",
    label: "Quality floor",
    status: "pass",
    message: `Weighted quality ${weightedQuality} clears the floor of ${floor}.`,
  };
}

function concentrationCheck(largest: {
  projectId: string;
  share: number;
}): Check {
  if (largest.share > 0.5) {
    return {
      id: "project-concentration",
      label: "Concentration",
      status: "warn",
      message: `Project ${largest.projectId} accounts for ${pct(largest.share)}% of tonnage.`,
    };
  }
  return {
    id: "project-concentration",
    label: "Concentration",
    status: "pass",
    message: "No single project exceeds 50% of tonnage.",
  };
}

function availabilityCheck(
  projects: Record<string, Project>,
  allocations: Allocation[],
): Check {
  const requested = new Map<string, number>();
  for (const { projectId, tonnes } of allocations) {
    requested.set(projectId, (requested.get(projectId) ?? 0) + tonnes);
  }
  const offenders: string[] = [];
  for (const [projectId, tonnes] of requested) {
    const project = projects[projectId];
    if (project !== undefined && tonnes > project.availableTonnes) {
      offenders.push(
        `${projectId} (${tonnes}t of ${project.availableTonnes}t)`,
      );
    }
  }
  if (offenders.length > 0) {
    return {
      id: "availability",
      label: "Availability",
      status: "fail",
      message: `Allocations exceed availability: ${offenders.join(", ")}.`,
    };
  }
  return {
    id: "availability",
    label: "Availability",
    status: "pass",
    message: "All allocations within available tonnage.",
  };
}

export function evaluatePortfolio(
  projects: Record<string, Project>,
  allocations: Allocation[],
  target: TargetProfile,
): Check[] {
  const aggregates = portfolioAggregates(projects, allocations);
  if (aggregates.totalTonnes === 0) return [];

  const checks: Check[] = [];
  if (target.budgetCents !== null) {
    checks.push(budgetCheck(aggregates.totalCostCents, target.budgetCents));
  }
  if (target.minRemovalShare !== null && aggregates.removalShare !== null) {
    checks.push(
      removalShareCheck(aggregates.removalShare, target.minRemovalShare),
    );
  }
  if (target.vintageMin !== null || target.vintageMax !== null) {
    checks.push(
      vintageWindowCheck(
        projects,
        allocations,
        target.vintageMin,
        target.vintageMax,
      ),
    );
  }
  if (target.qualityFloor !== null && aggregates.weightedQuality !== null) {
    checks.push(
      qualityFloorCheck(aggregates.weightedQuality, target.qualityFloor),
    );
  }
  if (aggregates.largestProjectShare !== null) {
    checks.push(concentrationCheck(aggregates.largestProjectShare));
  }
  checks.push(availabilityCheck(projects, allocations));
  return checks;
}
