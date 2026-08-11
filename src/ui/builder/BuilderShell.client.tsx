"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { type SavedPortfolio, useDraftStore } from "../../state/draftStore";
import { Builder } from "./Builder.client";
import { SaveBar } from "./SaveBar.client";

/** null means the slug does not exist (404); other failures throw. */
async function fetchPortfolio(
  slug: string,
  signal: AbortSignal,
): Promise<SavedPortfolio | null> {
  const res = await fetch(`/api/portfolios/${slug}`, { signal });
  if (res.status === 404) return null;
  if (!res.ok)
    throw new Error(`GET /api/portfolios/${slug} returned ${res.status}`);
  return (await res.json()) as SavedPortfolio;
}

/**
 * Slug-aware wrapper around the builder: `/build` edits a fresh draft;
 * `/build?slug=x` loads the saved portfolio into the draft store once, then
 * every edit stays local until the next explicit save (ADR 10 — the draft
 * never lives in the query cache).
 */
export function BuilderShell() {
  const slug = useSearchParams().get("slug");
  const loadFrom = useDraftStore((state) => state.loadFrom);
  // The slug the draft was hydrated from (held in the store): blocks
  // re-hydration on refetches and on the navigation after a first save.
  const sourceSlug = useDraftStore((state) => state.sourceSlug);

  const { data, isPending, isError } = useQuery({
    queryKey: ["portfolio", slug],
    enabled: slug !== null,
    queryFn: ({ signal }) => {
      if (slug === null) throw new Error("unreachable: query disabled");
      return fetchPortfolio(slug, signal);
    },
  });

  useEffect(() => {
    if (slug === null || !data || sourceSlug === slug) return;
    loadFrom(data);
  }, [slug, data, sourceSlug, loadFrom]);

  if (slug !== null && sourceSlug !== slug) {
    if (data === null && !isPending) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-sm border border-foreground/15 px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">Portfolio not found</h2>
          <p className="max-w-prose text-sm text-foreground/60">
            No portfolio matches this link — it may have been mistyped, or it
            never existed.
          </p>
          <Link
            href="/build"
            className="rounded-xs text-sm underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
          >
            Start a new portfolio
          </Link>
        </div>
      );
    }
    if (isError) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-sm border border-foreground/15 px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">
            Could not load this portfolio
          </h2>
          <p className="max-w-prose text-sm text-foreground/60">
            Something went wrong while fetching it — reload the page to try
            again.
          </p>
          <Link
            href="/build"
            className="rounded-xs text-sm underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
          >
            Start a new portfolio
          </Link>
        </div>
      );
    }
    return (
      <p className="rounded-sm border border-foreground/15 py-16 text-center text-sm text-foreground/60">
        Loading portfolio…
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <SaveBar />
      <Builder />
    </div>
  );
}
