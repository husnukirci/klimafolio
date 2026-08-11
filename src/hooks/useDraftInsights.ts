"use client";

import { useMemo } from "react";

import {
  type Aggregates,
  type Allocation,
  type Check,
  evaluatePortfolio,
  portfolioAggregates,
} from "../domain";
import { useDraftStore } from "../state/draftStore";

export interface DraftInsights {
  aggregates: Aggregates;
  checks: Check[];
}

/**
 * Derives aggregates and target checks from the draft on every change,
 * entirely in the browser: the domain module is pure TS, so no server
 * round-trip is involved.
 */
export function useDraftInsights(): DraftInsights {
  const allocations = useDraftStore((state) => state.allocations);
  const projectCache = useDraftStore((state) => state.projectCache);
  const target = useDraftStore((state) => state.target);

  return useMemo(() => {
    const allocationList: Allocation[] = Object.entries(allocations).map(
      ([projectId, tonnes]) => ({ projectId, tonnes }),
    );
    return {
      aggregates: portfolioAggregates(projectCache, allocationList),
      checks: evaluatePortfolio(projectCache, allocationList, target),
    };
  }, [allocations, projectCache, target]);
}
