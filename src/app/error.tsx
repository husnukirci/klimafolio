"use client";

export default function CatalogError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="max-w-prose font-mono text-sm text-foreground/70">
        {error.message}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-sm border border-foreground/25 px-3 py-1.5 text-sm hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
      >
        Try again
      </button>
    </main>
  );
}
