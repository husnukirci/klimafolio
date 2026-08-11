"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import type { PortfolioData } from "../domain";

async function duplicatePortfolio(data: PortfolioData): Promise<string> {
  const res = await fetch("/api/portfolios", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Duplicate returned ${res.status}`);
  const body = (await res.json()) as { slug: string };
  return body.slug;
}

/**
 * "Duplicate to edit" on the shared read-only view: POSTs a copy under a new
 * slug and opens it in the builder. The source portfolio is never touched.
 */
export function DuplicateButton({ data }: { data: PortfolioData }) {
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: duplicatePortfolio,
    onSuccess: (slug) => router.push(`/build?slug=${slug}`),
  });

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={mutation.isPending || mutation.isSuccess}
        onClick={() => mutation.mutate(data)}
        className="h-8 rounded-sm border border-foreground/25 px-3 text-sm font-medium hover:bg-foreground/[0.04] disabled:border-foreground/10 disabled:text-foreground/40 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
      >
        {mutation.isPending || mutation.isSuccess
          ? "Duplicating…"
          : "Duplicate to edit"}
      </button>
      <p aria-live="polite" className="text-xs">
        {mutation.isError && (
          <span className="text-fail">Could not duplicate — try again.</span>
        )}
      </p>
    </div>
  );
}
