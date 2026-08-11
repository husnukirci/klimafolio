import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import {
  allocationCostCents,
  evaluatePortfolio,
  portfolioAggregates,
} from "@/domain";
import { getPortfolio } from "@/server/queries";
import { DuplicateButton } from "@/ui/DuplicateButton.client";
import { AggregateHeader } from "@/ui/builder/AggregateHeader.client";
import { ChecksPanel } from "@/ui/builder/ChecksPanel.client";
import { formatEuroCents, formatTonnes } from "@/ui/format";

// Deduped per request so metadata and page share one query. No loading.tsx
// here for the same reason as /projects/[id]: a Suspense boundary above the
// page would flush a 200 before notFound() can produce a real 404.
const getPortfolioCached = cache(getPortfolio);

export async function generateMetadata({
  params,
}: PageProps<"/p/[slug]">): Promise<Metadata> {
  const portfolio = await getPortfolioCached((await params).slug);
  if (!portfolio) notFound();
  return { title: `${portfolio.name} — klimafolio` };
}

export default async function SharedPortfolioPage({
  params,
}: PageProps<"/p/[slug]">) {
  const { slug } = await params;
  const portfolio = await getPortfolioCached(slug);
  if (!portfolio) notFound();

  // Same domain module the builder runs in the browser, so the numbers on
  // the shared view are identical to the builder's for the same data (ADR 3).
  const projectsById = Object.fromEntries(
    portfolio.projects.map((project) => [project.id, project]),
  );
  const aggregates = portfolioAggregates(projectsById, portfolio.allocations);
  const checks = evaluatePortfolio(
    projectsById,
    portfolio.allocations,
    portfolio.target,
  );

  const rows = portfolio.allocations.flatMap((allocation) => {
    const project = projectsById[allocation.projectId];
    return project === undefined
      ? []
      : [{ project, tonnes: allocation.tonnes }];
  });

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10">
      <nav aria-label="Breadcrumb">
        <Link
          href="/"
          className="rounded-xs text-sm text-foreground/70 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
        >
          ← Catalog
        </Link>
      </nav>
      <header className="flex flex-col gap-2">
        <p className="text-xs tracking-wide text-foreground/60 uppercase">
          Shared portfolio · read-only
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            {portfolio.name}
          </h1>
          <DuplicateButton
            data={{
              name: `Copy of ${portfolio.name}`.slice(0, 200),
              target: portfolio.target,
              allocations: portfolio.allocations,
            }}
          />
        </div>
      </header>

      <AggregateHeader aggregates={aggregates} />

      <section aria-labelledby="allocations-heading">
        <h2 id="allocations-heading" className="mb-2 text-sm font-semibold">
          Allocations
        </h2>
        <ul className="flex flex-col divide-y divide-foreground/10 rounded-sm border border-foreground/15">
          {rows.map(({ project, tonnes }) => (
            <li key={project.id} className="flex items-center gap-3 px-3 py-2">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/projects/${project.id}`}
                  className="rounded-xs text-sm font-medium underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
                >
                  {project.name}
                </Link>
                <p className="text-xs text-foreground/60">
                  {formatEuroCents(project.priceCentsPerTonne)}/t
                </p>
              </div>
              <p className="w-24 text-right font-mono text-sm tabular-nums">
                {formatTonnes(tonnes)}
              </p>
              <p className="w-24 text-right font-mono text-sm tabular-nums">
                {formatEuroCents(allocationCostCents(project, tonnes))}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="checks-heading">
        <h2 id="checks-heading" className="mb-2 text-sm font-semibold">
          Checks
        </h2>
        <ChecksPanel checks={checks} />
      </section>
    </main>
  );
}
