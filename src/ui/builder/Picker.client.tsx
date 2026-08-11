"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import type { Pathway } from "../../domain";
import type { ProjectList } from "../../server/queries";
import { useDraftStore } from "../../state/draftStore";
import { QualityBadge } from "../QualityBadge";
import { PATHWAY_LABELS, formatEuroCents } from "../format";

const PATHWAYS: Pathway[] = ["removal", "avoidance"];

const inputClass =
  "h-8 rounded-sm border border-foreground/25 bg-background px-2 text-sm focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none";

async function fetchProjects(
  q: string,
  pathway: Pathway | "",
  signal: AbortSignal,
): Promise<ProjectList> {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (pathway) params.set("pathway", pathway);
  const query = params.size > 0 ? `?${params}` : "";
  const res = await fetch(`/api/projects${query}`, { signal });
  if (!res.ok) throw new Error(`GET /api/projects returned ${res.status}`);
  return (await res.json()) as ProjectList;
}

/**
 * Compact catalog picker for the builder: free-text + pathway filter only
 * (the full filter set lives on the catalog page). Server state comes from
 * TanStack Query; the draft itself never touches the query cache.
 */
export function Picker() {
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [pathway, setPathway] = useState<Pathway | "">("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    debounceRef.current = setTimeout(() => setQ(search), 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  const { data, isPending, isError } = useQuery({
    queryKey: ["projects", { q, pathway }],
    queryFn: ({ signal }) => fetchProjects(q, pathway, signal),
  });

  const allocations = useDraftStore((state) => state.allocations);
  const addProject = useDraftStore((state) => state.addProject);

  return (
    <section aria-label="Project picker" className="flex flex-col gap-3">
      <div className="flex gap-2">
        <label className="flex flex-1 flex-col gap-1 text-xs text-foreground/70">
          Search
          <input
            type="search"
            value={search}
            placeholder="Name, country, method"
            className={inputClass}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-foreground/70">
          Pathway
          <select
            value={pathway}
            className={inputClass}
            onChange={(e) => setPathway(e.currentTarget.value as Pathway | "")}
          >
            <option value="">All</option>
            {PATHWAYS.map((p) => (
              <option key={p} value={p}>
                {PATHWAY_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isPending && (
        <p className="py-8 text-center text-sm text-foreground/60">
          Loading projects…
        </p>
      )}
      {isError && (
        <p className="py-8 text-center text-sm text-fail">
          Could not load projects. Retrying…
        </p>
      )}
      {data && data.items.length === 0 && (
        <p className="py-8 text-center text-sm text-foreground/60">
          No projects match.
        </p>
      )}

      {data && data.items.length > 0 && (
        <ul className="flex flex-col divide-y divide-foreground/10 overflow-y-auto rounded-sm border border-foreground/15">
          {data.items.map((project) => {
            const added = allocations[project.id] !== undefined;
            return (
              <li
                key={project.id}
                className="flex items-center gap-3 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{project.name}</p>
                  <p className="text-xs text-foreground/60">
                    {PATHWAY_LABELS[project.pathway]} · {project.vintage} ·{" "}
                    {formatEuroCents(project.priceCentsPerTonne)}/t
                  </p>
                </div>
                <QualityBadge quality={project.quality} band={project.band} />
                <button
                  type="button"
                  disabled={added}
                  onClick={() => addProject(project)}
                  className="h-7 rounded-sm border border-foreground/25 px-2 text-xs font-medium disabled:border-foreground/10 disabled:text-foreground/40 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
                >
                  {added ? "Added" : `Add`}
                  <span className="sr-only"> {project.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
