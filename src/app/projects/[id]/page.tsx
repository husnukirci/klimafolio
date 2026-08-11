import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { getProject } from "@/server/queries";
import { QualityBadge } from "@/ui/QualityBadge";
import { SubScoreBars } from "@/ui/SubScoreBars";
import {
  METHOD_LABELS,
  PATHWAY_LABELS,
  formatEuroCents,
  formatTonnes,
} from "@/ui/format";

// Deduped per request so metadata and page share one query. This route must
// not gain a loading.tsx: a Suspense boundary above the page would flush a
// 200 status line before notFound() can turn the response into a real 404
// (which is why the catalog skeleton lives scoped inside the (catalog) group).
const getProjectCached = cache(getProject);

export async function generateMetadata({
  params,
}: PageProps<"/projects/[id]">): Promise<Metadata> {
  const project = await getProjectCached((await params).id);
  if (!project) notFound();
  return { title: `${project.name} — klimafolio` };
}

export default async function ProjectPage({
  params,
}: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const project = await getProjectCached(id);
  if (!project) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-10">
      <nav aria-label="Breadcrumb">
        <Link
          href="/"
          className="rounded-xs text-sm text-foreground/70 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
        >
          ← Catalog
        </Link>
      </nav>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            {project.name}
          </h1>
          <QualityBadge quality={project.quality} band={project.band} />
        </div>
        <p className="text-sm text-foreground/60">
          {project.registry} · {project.country}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-block rounded-full border border-foreground/20 px-2 py-0.5 text-xs">
            {METHOD_LABELS[project.method]}
          </span>
          <span>{PATHWAY_LABELS[project.pathway]}</span>
          <span aria-hidden className="text-foreground/40">
            ·
          </span>
          <span>
            Vintage{" "}
            <span className="font-mono tabular-nums">{project.vintage}</span>
          </span>
        </div>
      </header>

      <p className="max-w-prose text-sm leading-relaxed text-foreground/80">
        {project.description}
      </p>

      <section
        aria-label="Price and availability"
        className="grid grid-cols-2 gap-4 rounded-sm border border-foreground/15 p-4 sm:max-w-md"
      >
        <div>
          <div className="text-xs text-foreground/60">Price per tonne</div>
          <div className="font-mono text-lg font-medium tabular-nums">
            {formatEuroCents(project.priceCentsPerTonne)}
          </div>
        </div>
        <div>
          <div className="text-xs text-foreground/60">Available</div>
          <div className="font-mono text-lg font-medium tabular-nums">
            {formatTonnes(project.availableTonnes)}
          </div>
        </div>
      </section>

      <section aria-labelledby="subscores-heading" className="sm:max-w-md">
        <h2 id="subscores-heading" className="mb-3 text-sm font-semibold">
          Quality sub-scores
        </h2>
        <SubScoreBars sub={project.sub} />
      </section>

      <section aria-labelledby="drivers-heading">
        <h2 id="drivers-heading" className="mb-3 text-sm font-semibold">
          What drives this score
        </h2>
        {project.drivers.length > 0 ? (
          <ul className="flex max-w-prose flex-col gap-2">
            {project.drivers.map((driver) => (
              <li
                key={driver.dimension}
                className="flex items-baseline gap-2 text-sm"
              >
                <span
                  className={`shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase ${
                    driver.kind === "strength"
                      ? "bg-q-strong/10 text-q-strong"
                      : "bg-q-weak/10 text-q-weak"
                  }`}
                >
                  {driver.kind}
                </span>
                <span className="text-foreground/80">{driver.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-foreground/60">
            No standout strengths or risks — every sub-score sits in the middle
            of the range.
          </p>
        )}
      </section>
    </main>
  );
}
