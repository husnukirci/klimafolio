import "./load-env";

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { getDb, getPool } from "../src/db/client";
import { projectToRow } from "../src/db/mappers";
import { projects } from "../src/db/schema";
import { seedFileSchema } from "../src/db/seedSchema";

async function main() {
  const seedPath = join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "src",
    "db",
    "seed-data.json",
  );
  const seed = seedFileSchema.parse(JSON.parse(readFileSync(seedPath, "utf8")));

  await getDb().transaction(async (tx) => {
    for (const project of seed.projects) {
      const row = projectToRow(project);
      await tx
        .insert(projects)
        .values(row)
        .onConflictDoUpdate({ target: projects.id, set: row });
    }
  });

  console.log(`seeded ${seed.projects.length} projects`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
