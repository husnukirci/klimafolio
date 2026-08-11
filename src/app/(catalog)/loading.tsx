const SKELETON_ROWS = 8;

export default function CatalogLoading() {
  return (
    <main
      aria-busy
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10"
    >
      <p className="sr-only">Loading projects…</p>
      <div className="flex flex-col gap-1" aria-hidden>
        <div className="h-7 w-40 motion-safe:animate-pulse rounded-sm bg-foreground/10" />
        <div className="h-4 w-96 max-w-full motion-safe:animate-pulse rounded-sm bg-foreground/10" />
      </div>
      <div className="flex flex-wrap gap-3" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="h-12 w-32 motion-safe:animate-pulse rounded-sm bg-foreground/10"
          />
        ))}
      </div>
      <div className="flex flex-col gap-2" aria-hidden>
        {Array.from({ length: SKELETON_ROWS }, (_, i) => (
          <div
            key={i}
            className="h-10 motion-safe:animate-pulse rounded-sm bg-foreground/10"
          />
        ))}
      </div>
    </main>
  );
}
