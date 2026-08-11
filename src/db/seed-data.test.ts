import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  REGISTRIES,
  buildSeedFile,
  serializeSeedFile,
} from "../../scripts/generate-seed";
import { projectToRow, rowToProject } from "./mappers";
import { seedFileSchema } from "./seedSchema";

const raw = readFileSync("src/db/seed-data.json", "utf8");

describe("seed data", () => {
  it("validates against the seed schema", () => {
    const seed = seedFileSchema.parse(JSON.parse(raw));
    expect(seed.projects).toHaveLength(80);
  });

  it("covers all six methods, both pathways, and only fictional registries", () => {
    const seed = seedFileSchema.parse(JSON.parse(raw));
    const methods = new Set(seed.projects.map((p) => p.method));
    const pathways = new Set(seed.projects.map((p) => p.pathway));
    const ids = new Set(seed.projects.map((p) => p.id));
    expect(methods.size).toBe(6);
    expect(pathways).toEqual(new Set(["removal", "avoidance"]));
    expect(ids.size).toBe(seed.projects.length);
    for (const project of seed.projects) {
      expect(REGISTRIES).toContain(project.registry);
    }
  });

  it("round-trips every project through the row mappers unchanged", () => {
    const seed = seedFileSchema.parse(JSON.parse(raw));
    for (const project of seed.projects) {
      expect(rowToProject(projectToRow(project))).toEqual(project);
    }
  });

  it("is byte-identical to what the generator produces (deterministic)", () => {
    expect(serializeSeedFile(buildSeedFile())).toBe(raw);
  });
});
