import Link from "next/link";

export default function PortfolioNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <h1 className="text-xl font-semibold">Portfolio not found</h1>
      <p className="text-sm text-foreground/60">
        No portfolio matches this link — it may have been mistyped, or it never
        existed.
      </p>
      <Link
        href="/build"
        className="rounded-xs text-sm underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
      >
        Build your own portfolio
      </Link>
    </main>
  );
}
