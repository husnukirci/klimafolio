import Link from "next/link";

export default function ProjectNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <h1 className="text-xl font-semibold">Project not found</h1>
      <p className="text-sm text-foreground/60">
        There is no project with this id — it may have been removed from the
        catalog.
      </p>
      <Link
        href="/"
        className="rounded-xs text-sm underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
      >
        Back to catalog
      </Link>
    </main>
  );
}
