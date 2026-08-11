import Link from "next/link";

import type { ProjectFilters } from "../server/queries";
import { encodeFilterParams } from "./filterParams";

const linkClass =
  "rounded-sm border border-foreground/25 px-2.5 py-1 hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none";
const disabledClass =
  "rounded-sm border border-foreground/10 px-2.5 py-1 text-foreground/35";

function pageHref(filters: ProjectFilters, page: number): string {
  const query = encodeFilterParams({ ...filters, page });
  return query.size > 0 ? `/?${query}` : "/";
}

export function Pagination({
  filters,
  total,
  page,
  pageSize,
}: {
  filters: ProjectFilters;
  total: number;
  page: number;
  pageSize: number;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center gap-3 text-sm text-foreground/70"
    >
      <span className="mr-auto">
        {total} {total === 1 ? "project" : "projects"} · page{" "}
        <span className="font-mono tabular-nums">{page}</span> of{" "}
        <span className="font-mono tabular-nums">{totalPages}</span>
      </span>
      {page > 1 ? (
        <Link
          rel="prev"
          href={pageHref(filters, page - 1)}
          className={linkClass}
        >
          Previous
        </Link>
      ) : (
        <span aria-disabled className={disabledClass}>
          Previous
        </span>
      )}
      {page < totalPages ? (
        <Link
          rel="next"
          href={pageHref(filters, page + 1)}
          className={linkClass}
        >
          Next
        </Link>
      ) : (
        <span aria-disabled className={disabledClass}>
          Next
        </span>
      )}
    </nav>
  );
}
