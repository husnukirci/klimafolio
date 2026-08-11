"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import type { ProjectFilters } from "../server/queries";
import {
  DEFAULT_SORT,
  METHODS,
  PATHWAYS,
  SORTS,
  encodeFilterParams,
  parseFilterParams,
} from "./filterParams";
import { METHOD_LABELS, PATHWAY_LABELS } from "./format";

const SORT_LABELS: Record<ProjectFilters["sort"], string> = {
  quality: "Highest quality",
  price: "Lowest price",
  vintage: "Newest vintage",
};

const selectClass =
  "h-8 rounded-sm border border-foreground/25 bg-background px-1.5 text-sm focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none";
const inputClass =
  "h-8 rounded-sm border border-foreground/25 bg-background px-2 text-sm focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none";
const labelClass = "flex flex-col gap-1 text-xs text-foreground/70";

/**
 * The URL is the single source of filter state: every control writes it via
 * router.replace and reads back from it. Text and number inputs are
 * uncontrolled edit buffers (so typing is not fought by re-renders); an
 * effect syncs their DOM values from the URL whenever it changes externally
 * (clear-filters link, back/forward), skipping the focused input.
 */
export function FilterBar({ registries }: { registries: string[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = parseFilterParams(new URLSearchParams(searchParams));
  const formRef = useRef<HTMLFormElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Debounced edits from different fields merge here and flush as ONE URL
  // write. With a timer per call instead, a second field edited within the
  // debounce window would cancel the first field's pending patch (or two
  // flushes would race router.replace's async commit) and silently drop it.
  const pendingRef = useRef<Partial<ProjectFilters>>({});

  // sort and page are navigation state, not filters — exclude them here
  const hasActiveFilters =
    encodeFilterParams({ ...filters, page: 1, sort: DEFAULT_SORT }).size > 0;

  function apply(patch: Partial<ProjectFilters>) {
    // Immediate writes flush any pending debounced edits with them, and parse
    // the live URL rather than the render-time closure, so nothing composed
    // in the meantime is lost.
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const merged = { ...pendingRef.current, ...patch };
    pendingRef.current = {};
    const current = parseFilterParams(
      new URLSearchParams(window.location.search),
    );
    const query = encodeFilterParams({ ...current, ...merged, page: 1 });
    router.replace(query.size > 0 ? `/?${query}` : "/");
  }

  function applyDebounced(patch: Partial<ProjectFilters>) {
    pendingRef.current = { ...pendingRef.current, ...patch };
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => apply({}), 300);
  }

  function cancelPending() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    pendingRef.current = {};
  }

  useEffect(() => cancelPending, []);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const urlValues: Record<string, string> = {
      q: filters.q ?? "",
      vintageMin: filters.vintageMin?.toString() ?? "",
      vintageMax: filters.vintageMax?.toString() ?? "",
      qualityMin: filters.qualityMin?.toString() ?? "",
      priceMax:
        filters.priceMaxCents !== undefined
          ? String(filters.priceMaxCents / 100)
          : "",
    };
    for (const [name, value] of Object.entries(urlValues)) {
      const input = form.elements.namedItem(name);
      if (
        input instanceof HTMLInputElement &&
        input !== document.activeElement &&
        input.value !== value
      ) {
        input.value = value;
      }
    }
  });

  function intOrUndefined(value: string): number | undefined {
    if (value.trim() === "") return undefined;
    const n = Number(value);
    return Number.isInteger(n) ? n : undefined;
  }

  return (
    <form
      ref={formRef}
      role="search"
      aria-label="Filter projects"
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => e.preventDefault()}
    >
      <label className={labelClass}>
        Search
        <input
          type="search"
          name="q"
          defaultValue={filters.q ?? ""}
          placeholder="Name, country, method"
          className={`${inputClass} w-44`}
          onChange={(e) => {
            const value = e.currentTarget.value.trim();
            applyDebounced({ q: value === "" ? undefined : value });
          }}
        />
      </label>

      <label className={labelClass}>
        Pathway
        <select
          name="pathway"
          value={filters.pathway ?? ""}
          className={selectClass}
          onChange={(e) =>
            apply({
              pathway: (e.currentTarget.value ||
                undefined) as ProjectFilters["pathway"],
            })
          }
        >
          <option value="">All</option>
          {PATHWAYS.map((pathway) => (
            <option key={pathway} value={pathway}>
              {PATHWAY_LABELS[pathway]}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Method
        <select
          name="method"
          value={filters.method ?? ""}
          className={selectClass}
          onChange={(e) =>
            apply({
              method: (e.currentTarget.value ||
                undefined) as ProjectFilters["method"],
            })
          }
        >
          <option value="">All</option>
          {METHODS.map((method) => (
            <option key={method} value={method}>
              {METHOD_LABELS[method]}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Registry
        <select
          name="registry"
          value={filters.registry ?? ""}
          className={`${selectClass} max-w-44`}
          onChange={(e) =>
            apply({ registry: e.currentTarget.value || undefined })
          }
        >
          <option value="">All</option>
          {registries.map((registry) => (
            <option key={registry} value={registry}>
              {registry}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex items-end gap-1.5">
        <legend className="mb-1 text-xs text-foreground/70">Vintage</legend>
        <label className={labelClass}>
          <span className="sr-only">Vintage from</span>
          <input
            type="number"
            name="vintageMin"
            min={1990}
            max={2100}
            placeholder="From"
            defaultValue={filters.vintageMin ?? ""}
            className={`${inputClass} w-20`}
            onChange={(e) =>
              applyDebounced({
                vintageMin: intOrUndefined(e.currentTarget.value),
              })
            }
          />
        </label>
        <span aria-hidden className="pb-1.5 text-foreground/40">
          –
        </span>
        <label className={labelClass}>
          <span className="sr-only">Vintage to</span>
          <input
            type="number"
            name="vintageMax"
            min={1990}
            max={2100}
            placeholder="To"
            defaultValue={filters.vintageMax ?? ""}
            className={`${inputClass} w-20`}
            onChange={(e) =>
              applyDebounced({
                vintageMax: intOrUndefined(e.currentTarget.value),
              })
            }
          />
        </label>
      </fieldset>

      <label className={labelClass}>
        Quality floor
        <input
          type="number"
          name="qualityMin"
          min={0}
          max={100}
          placeholder="0–100"
          defaultValue={filters.qualityMin ?? ""}
          className={`${inputClass} w-20`}
          onChange={(e) =>
            applyDebounced({
              qualityMin: intOrUndefined(e.currentTarget.value),
            })
          }
        />
      </label>

      <label className={labelClass}>
        Max price € / t
        <input
          type="number"
          name="priceMax"
          min={0}
          placeholder="Any"
          defaultValue={
            filters.priceMaxCents !== undefined
              ? filters.priceMaxCents / 100
              : ""
          }
          className={`${inputClass} w-24`}
          onChange={(e) => {
            const euros = Number(e.currentTarget.value);
            applyDebounced({
              priceMaxCents:
                e.currentTarget.value.trim() === "" ||
                !Number.isFinite(euros) ||
                euros < 0
                  ? undefined
                  : Math.round(euros * 100),
            });
          }}
        />
      </label>

      <label className={labelClass}>
        Sort by
        <select
          name="sort"
          value={filters.sort}
          className={selectClass}
          onChange={(e) =>
            apply({ sort: e.currentTarget.value as ProjectFilters["sort"] })
          }
        >
          {SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {SORT_LABELS[sort]}
            </option>
          ))}
        </select>
      </label>

      {hasActiveFilters && (
        <Link
          onClick={cancelPending}
          href={filters.sort !== DEFAULT_SORT ? `/?sort=${filters.sort}` : "/"}
          className="rounded-xs pb-1.5 text-sm underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
        >
          Clear filters
        </Link>
      )}
    </form>
  );
}
