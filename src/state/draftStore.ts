import { create } from "zustand";

import type { Allocation, TargetProfile } from "../domain";
import type { ProjectWithScore } from "../server/queries";

export interface DraftState {
  name: string;
  target: TargetProfile;
  allocations: Record<string, number>;
  projectCache: Record<string, ProjectWithScore>;
  /** Slug of the saved portfolio this draft came from; null = unsaved. */
  sourceSlug: string | null;
}

export interface SavedPortfolio {
  slug: string;
  name: string;
  target: TargetProfile;
  allocations: Allocation[];
  projects: ProjectWithScore[];
}

export interface DraftActions {
  setName: (name: string) => void;
  addProject: (project: ProjectWithScore) => void;
  setTonnes: (projectId: string, tonnes: number) => void;
  remove: (projectId: string) => void;
  setTarget: (patch: Partial<TargetProfile>) => void;
  reset: () => void;
  loadFrom: (portfolio: SavedPortfolio) => void;
  markSaved: (slug: string) => void;
}

const emptyDraft = (): DraftState => ({
  name: "",
  target: {
    budgetCents: null,
    minRemovalShare: null,
    vintageMin: null,
    vintageMax: null,
    qualityFloor: null,
  },
  allocations: {},
  projectCache: {},
  sourceSlug: null,
});

export const useDraftStore = create<DraftState & DraftActions>()((set) => ({
  ...emptyDraft(),

  setName: (name) => set({ name }),

  addProject: (project) =>
    set((state) => {
      if (state.allocations[project.id] !== undefined) return state;
      return {
        allocations: { ...state.allocations, [project.id]: 1 },
        projectCache: { ...state.projectCache, [project.id]: project },
      };
    }),

  setTonnes: (projectId, tonnes) =>
    set((state) => {
      const project = state.projectCache[projectId];
      if (project === undefined) return state;
      const clamped = Math.min(
        project.availableTonnes,
        Math.max(1, Math.round(tonnes)),
      );
      return { allocations: { ...state.allocations, [projectId]: clamped } };
    }),

  remove: (projectId) =>
    set((state) => {
      const allocations = { ...state.allocations };
      const projectCache = { ...state.projectCache };
      delete allocations[projectId];
      delete projectCache[projectId];
      return { allocations, projectCache };
    }),

  setTarget: (patch) =>
    set((state) => ({ target: { ...state.target, ...patch } })),

  reset: () => set(emptyDraft()),

  markSaved: (slug) => set({ sourceSlug: slug }),

  loadFrom: (portfolio) =>
    set({
      sourceSlug: portfolio.slug,
      name: portfolio.name,
      target: portfolio.target,
      allocations: Object.fromEntries(
        portfolio.allocations.map((a) => [a.projectId, a.tonnes]),
      ),
      projectCache: Object.fromEntries(
        portfolio.projects.map((p) => [p.id, p]),
      ),
    }),
}));
