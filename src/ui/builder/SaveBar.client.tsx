"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import type { PortfolioData } from "../../domain";
import { useDraftStore } from "../../state/draftStore";

interface SaveRequest {
  slug: string | null;
  data: PortfolioData;
}

async function savePortfolio({ slug, data }: SaveRequest): Promise<string> {
  const res = await fetch(
    slug === null ? "/api/portfolios" : `/api/portfolios/${slug}`,
    {
      method: slug === null ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
  );
  if (!res.ok) throw new Error(`Save returned ${res.status}`);
  const body = (await res.json()) as { slug: string };
  return body.slug;
}

/**
 * Name input + save button + share affordance. POST creates and navigates to
 * `/build?slug=<new>`; PUT updates in place (the slug never changes).
 */
export function SaveBar() {
  const router = useRouter();
  const urlSlug = useSearchParams().get("slug");
  const queryClient = useQueryClient();
  const name = useDraftStore((state) => state.name);
  const setName = useDraftStore((state) => state.setName);
  const target = useDraftStore((state) => state.target);
  const allocations = useDraftStore((state) => state.allocations);
  const sourceSlug = useDraftStore((state) => state.sourceSlug);
  const markSaved = useDraftStore((state) => state.markSaved);
  const allocationCount = Object.keys(allocations).length;

  // The URL wins when present; store provenance covers the case where the
  // user detoured through the catalog and came back to a bare /build —
  // the draft is still the saved portfolio, so saving must stay an update,
  // not a silent fork.
  const slug = urlSlug ?? sourceSlug;

  const mutation = useMutation({
    mutationFn: savePortfolio,
    onSuccess: (savedSlug) => {
      // Drop any cached copy so a later load fetches the saved version.
      void queryClient.invalidateQueries({
        queryKey: ["portfolio", savedSlug],
      });
      // markSaved before the navigation so the shell never re-hydrates
      // over the draft that was just saved.
      markSaved(savedSlug);
      if (urlSlug !== savedSlug) router.push(`/build?slug=${savedSlug}`);
    },
  });

  const blocker =
    name.trim() === ""
      ? "Name the portfolio to save it."
      : allocationCount === 0
        ? "Add at least one project to save."
        : null;
  const shareSlug = mutation.data ?? slug;

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-sm border border-foreground/15 px-4 py-3">
      <label className="flex flex-1 basis-56 flex-col gap-1 text-xs text-foreground/70">
        Portfolio name
        <input
          type="text"
          value={name}
          maxLength={200}
          placeholder="e.g. 2026 offsets shortlist"
          className="h-8 rounded-sm border border-foreground/25 bg-background px-2 text-sm focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
          onChange={(e) => setName(e.currentTarget.value)}
          onBlur={(e) => setName(e.currentTarget.value.trim())}
        />
      </label>

      <button
        type="button"
        disabled={blocker !== null || mutation.isPending}
        onClick={() =>
          mutation.mutate({
            slug,
            data: {
              name: name.trim(),
              target,
              allocations: Object.entries(allocations).map(
                ([projectId, tonnes]) => ({ projectId, tonnes }),
              ),
            },
          })
        }
        className="h-8 rounded-sm border border-foreground/25 px-3 text-sm font-medium hover:bg-foreground/[0.04] disabled:border-foreground/10 disabled:text-foreground/40 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
      >
        {mutation.isPending ? "Saving…" : slug === null ? "Save" : "Update"}
      </button>

      <p
        aria-live="polite"
        className="min-h-5 basis-full text-xs sm:basis-auto"
      >
        {mutation.isError ? (
          <span className="text-fail">Could not save — try again.</span>
        ) : blocker !== null ? (
          <span className="text-foreground/60">{blocker}</span>
        ) : shareSlug !== null ? (
          <span className="text-foreground/70">
            {mutation.isSuccess && "Saved — "}
            share{" "}
            <Link
              href={`/p/${shareSlug}`}
              className="rounded-xs underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
            >
              /p/{shareSlug}
            </Link>
          </span>
        ) : null}
      </p>
    </div>
  );
}
