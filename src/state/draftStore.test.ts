import { beforeEach, expect, test } from "vitest";

import type { ProjectWithScore } from "@/server/queries";
import { useDraftStore } from "./draftStore";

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

const alpha = fixture({ id: "prj-a", name: "Alpha", availableTonnes: 500 });
const beta = fixture({ id: "prj-b", name: "Beta", availableTonnes: 100 });

beforeEach(() => {
  useDraftStore.getState().reset();
});

test("setName updates the draft name", () => {
  useDraftStore.getState().setName("My mix");
  expect(useDraftStore.getState().name).toBe("My mix");
});

test("addProject allocates 1 tonne and caches the project", () => {
  useDraftStore.getState().addProject(alpha);
  const state = useDraftStore.getState();
  expect(state.allocations).toEqual({ "prj-a": 1 });
  expect(state.projectCache["prj-a"]).toEqual(alpha);
});

test("addProject on an already-added project keeps its tonnes", () => {
  useDraftStore.getState().addProject(alpha);
  useDraftStore.getState().setTonnes("prj-a", 40);
  useDraftStore.getState().addProject(alpha);
  expect(useDraftStore.getState().allocations["prj-a"]).toBe(40);
});

test("setTonnes clamps to 1..availableTonnes and rounds to integers", () => {
  useDraftStore.getState().addProject(beta);
  useDraftStore.getState().setTonnes("prj-b", 0);
  expect(useDraftStore.getState().allocations["prj-b"]).toBe(1);
  useDraftStore.getState().setTonnes("prj-b", 250);
  expect(useDraftStore.getState().allocations["prj-b"]).toBe(100);
  useDraftStore.getState().setTonnes("prj-b", 42.6);
  expect(useDraftStore.getState().allocations["prj-b"]).toBe(43);
});

test("setTonnes on a project not in the draft is a no-op", () => {
  useDraftStore.getState().setTonnes("prj-missing", 10);
  expect(useDraftStore.getState().allocations).toEqual({});
});

test("remove drops the allocation and its cache entry", () => {
  useDraftStore.getState().addProject(alpha);
  useDraftStore.getState().addProject(beta);
  useDraftStore.getState().remove("prj-a");
  const state = useDraftStore.getState();
  expect(state.allocations).toEqual({ "prj-b": 1 });
  expect(state.projectCache["prj-a"]).toBeUndefined();
});

test("setTarget patches only the given fields", () => {
  useDraftStore.getState().setTarget({ budgetCents: 5_000_00 });
  useDraftStore.getState().setTarget({ qualityFloor: 70 });
  const { target } = useDraftStore.getState();
  expect(target.budgetCents).toBe(5_000_00);
  expect(target.qualityFloor).toBe(70);
  expect(target.minRemovalShare).toBeNull();
});

test("reset restores the empty draft", () => {
  useDraftStore.getState().addProject(alpha);
  useDraftStore.getState().setTarget({ budgetCents: 100 });
  useDraftStore.getState().reset();
  const state = useDraftStore.getState();
  expect(state.name).toBe("");
  expect(state.allocations).toEqual({});
  expect(state.projectCache).toEqual({});
  expect(state.target).toEqual({
    budgetCents: null,
    minRemovalShare: null,
    vintageMin: null,
    vintageMax: null,
    qualityFloor: null,
  });
});

test("markSaved records the slug a fresh draft was saved under", () => {
  expect(useDraftStore.getState().sourceSlug).toBeNull();
  useDraftStore.getState().markSaved("abc123xyz");
  expect(useDraftStore.getState().sourceSlug).toBe("abc123xyz");
  useDraftStore.getState().reset();
  expect(useDraftStore.getState().sourceSlug).toBeNull();
});

test("loadFrom replaces the draft with a saved portfolio", () => {
  useDraftStore.getState().addProject(beta);
  useDraftStore.getState().loadFrom({
    slug: "abc123xyz",
    name: "Saved mix",
    target: {
      budgetCents: 9_000_00,
      minRemovalShare: 0.5,
      vintageMin: null,
      vintageMax: null,
      qualityFloor: null,
    },
    allocations: [{ projectId: "prj-a", tonnes: 25 }],
    projects: [alpha],
  });
  const state = useDraftStore.getState();
  expect(state.sourceSlug).toBe("abc123xyz");
  expect(state.name).toBe("Saved mix");
  expect(state.target.budgetCents).toBe(9_000_00);
  expect(state.allocations).toEqual({ "prj-a": 25 });
  expect(state.projectCache).toEqual({ "prj-a": alpha });
});
