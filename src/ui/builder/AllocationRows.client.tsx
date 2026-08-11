"use client";

import Link from "next/link";
import { useState } from "react";

import { allocationCostCents } from "../../domain";
import { useDraftStore } from "../../state/draftStore";
import { formatEuroCents, formatTonnes } from "../format";

function TonnageInput({
  projectId,
  tonnes,
  availableTonnes,
  name,
}: {
  projectId: string;
  tonnes: number;
  availableTonnes: number;
  name: string;
}) {
  const setTonnes = useDraftStore((state) => state.setTonnes);
  // While focused the raw keystrokes stay visible; the store clamps each
  // commit, and blur snaps the field back to the clamped value.
  const [buffer, setBuffer] = useState<string | null>(null);

  return (
    <input
      type="number"
      min={1}
      max={availableTonnes}
      value={buffer ?? tonnes}
      aria-label={`Tonnes for ${name}`}
      className="h-8 w-24 rounded-sm border border-foreground/25 bg-background px-2 text-right text-sm tabular-nums focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
      onChange={(e) => {
        const raw = e.currentTarget.value;
        setBuffer(raw);
        const parsed = Number(raw);
        if (raw.trim() !== "" && Number.isFinite(parsed)) {
          setTonnes(projectId, parsed);
        }
      }}
      onBlur={() => setBuffer(null)}
    />
  );
}

/** The draft's allocation list: one row per project with a tonnage input. */
export function AllocationRows() {
  const allocations = useDraftStore((state) => state.allocations);
  const projectCache = useDraftStore((state) => state.projectCache);
  const remove = useDraftStore((state) => state.remove);

  const rows = Object.entries(allocations).flatMap(([projectId, tonnes]) => {
    const project = projectCache[projectId];
    return project === undefined ? [] : [{ project, tonnes }];
  });

  if (rows.length === 0) {
    return (
      <p className="rounded-sm border border-foreground/15 px-6 py-8 text-center text-sm text-foreground/60">
        No projects in the draft yet — add some from the picker, or browse the{" "}
        <Link
          href="/"
          className="rounded-xs underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
        >
          catalog
        </Link>{" "}
        with the full filter set.
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-foreground/10 rounded-sm border border-foreground/15">
      {rows.map(({ project, tonnes }) => (
        <li key={project.id} className="flex items-center gap-3 px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{project.name}</p>
            <p className="text-xs text-foreground/60">
              {formatEuroCents(project.priceCentsPerTonne)}/t ·{" "}
              {formatTonnes(project.availableTonnes)} available
            </p>
          </div>
          <TonnageInput
            projectId={project.id}
            tonnes={tonnes}
            availableTonnes={project.availableTonnes}
            name={project.name}
          />
          <p className="w-24 text-right font-mono text-sm tabular-nums">
            {formatEuroCents(allocationCostCents(project, tonnes))}
          </p>
          <button
            type="button"
            onClick={() => remove(project.id)}
            className="h-7 rounded-sm border border-foreground/25 px-2 text-xs focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
          >
            Remove
            <span className="sr-only"> {project.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
