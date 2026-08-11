import { DomainError } from "./errors";
import { overallQuality } from "./scoring";
import type { Allocation, Method, Pathway, Project } from "./types";

export interface Aggregates {
  totalTonnes: number;
  totalCostCents: number;
  blendedPriceCentsPerTonne: number | null; // null when no tonnes
  weightedQuality: number | null; // tonnage-weighted, rounded
  removalShare: number | null; // 0-1
  pathwayShares: Partial<Record<Pathway, number>>;
  methodShares: Partial<Record<Method, number>>;
  vintageRange: { min: number; max: number } | null;
  largestProjectShare: { projectId: string; share: number } | null;
}

/** Cost of one allocation, in integer cents. */
export function allocationCostCents(project: Project, tonnes: number): number {
  return tonnes * project.priceCentsPerTonne;
}

function resolveProject(
  projects: Record<string, Project>,
  projectId: string,
): Project {
  const project = projects[projectId];
  if (project === undefined) {
    throw new DomainError(`Unknown project id in allocation: ${projectId}`);
  }
  return project;
}

export function portfolioAggregates(
  projects: Record<string, Project>,
  allocations: Allocation[],
): Aggregates {
  let totalTonnes = 0;
  let totalCostCents = 0;
  let qualityTonnes = 0;
  let removalTonnes = 0;
  const pathwayTonnes: Partial<Record<Pathway, number>> = {};
  const methodTonnes: Partial<Record<Method, number>> = {};
  const projectTonnes = new Map<string, number>();
  let vintageRange: { min: number; max: number } | null = null;

  for (const { projectId, tonnes } of allocations) {
    const project = resolveProject(projects, projectId);
    totalTonnes += tonnes;
    totalCostCents += tonnes * project.priceCentsPerTonne;
    qualityTonnes += tonnes * overallQuality(project.sub);
    if (project.pathway === "removal") removalTonnes += tonnes;
    pathwayTonnes[project.pathway] =
      (pathwayTonnes[project.pathway] ?? 0) + tonnes;
    methodTonnes[project.method] = (methodTonnes[project.method] ?? 0) + tonnes;
    projectTonnes.set(projectId, (projectTonnes.get(projectId) ?? 0) + tonnes);
    vintageRange =
      vintageRange === null
        ? { min: project.vintage, max: project.vintage }
        : {
            min: Math.min(vintageRange.min, project.vintage),
            max: Math.max(vintageRange.max, project.vintage),
          };
  }

  if (totalTonnes === 0) {
    return {
      totalTonnes: 0,
      totalCostCents: 0,
      blendedPriceCentsPerTonne: null,
      weightedQuality: null,
      removalShare: null,
      pathwayShares: {},
      methodShares: {},
      vintageRange: null,
      largestProjectShare: null,
    };
  }

  const toShare = (tonnes: number): number => tonnes / totalTonnes;

  const pathwayShares: Partial<Record<Pathway, number>> = {};
  for (const [pathway, tonnes] of Object.entries(pathwayTonnes)) {
    pathwayShares[pathway as Pathway] = toShare(tonnes);
  }
  const methodShares: Partial<Record<Method, number>> = {};
  for (const [method, tonnes] of Object.entries(methodTonnes)) {
    methodShares[method as Method] = toShare(tonnes);
  }

  let largestProjectShare: { projectId: string; share: number } | null = null;
  for (const [projectId, tonnes] of projectTonnes) {
    if (
      largestProjectShare === null ||
      toShare(tonnes) > largestProjectShare.share
    ) {
      largestProjectShare = { projectId, share: toShare(tonnes) };
    }
  }

  return {
    totalTonnes,
    totalCostCents,
    blendedPriceCentsPerTonne: Math.round(totalCostCents / totalTonnes),
    weightedQuality: Math.round(qualityTonnes / totalTonnes),
    removalShare: toShare(removalTonnes),
    pathwayShares,
    methodShares,
    vintageRange,
    largestProjectShare,
  };
}
