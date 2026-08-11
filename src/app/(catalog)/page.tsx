import Link from "next/link";

import { listProjects, listRegistries } from "@/server/queries";
import { FilterBar } from "@/ui/FilterBar.client";
import { Pagination } from "@/ui/Pagination";
import { ProjectTable } from "@/ui/ProjectTable";
import { parseFilterParams } from "@/ui/filterParams";

function toSearchParams(
  raw: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value)) for (const v of value) params.append(key, v);
  }
  return params;
}

export default async function CatalogPage({ searchParams }: PageProps<"/">) {
  const filters = parseFilterParams(toSearchParams(await searchParams));
  const [list, registries] = await Promise.all([
    listProjects(filters),
    listRegistries(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">klimafolio</h1>
          <p className="text-sm text-foreground/60">
            Compose a carbon credit portfolio you can defend. Synthetic dataset;
            any resemblance to real projects or registries is coincidental.
          </p>
        </div>
        <nav>
          <Link
            href="/build"
            className="rounded-xs text-sm font-medium underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
          >
            Portfolio builder →
          </Link>
        </nav>
      </header>

      <FilterBar registries={registries} />

      {list.items.length > 0 ? (
        <ProjectTable projects={list.items} />
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-sm border border-foreground/15 py-16 text-center">
          <p className="text-sm font-medium">No projects match</p>
          <Link
            href="/"
            className="rounded-xs text-sm underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
          >
            Clear filters
          </Link>
        </div>
      )}

      <Pagination
        filters={filters}
        total={list.total}
        page={list.page}
        pageSize={list.pageSize}
      />
    </main>
  );
}
