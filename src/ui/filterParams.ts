import type { ProjectFilters } from "../server/queries";

/**
 * Codec between URLSearchParams and ProjectFilters. The URL is the single
 * source of filter state, so both directions must be total: parsing never
 * throws (invalid values fall back to defaults) and encoding elides defaults
 * so canonical URLs stay short and shareable.
 *
 * Param names match the REST query contract (docs/api.md) so a catalog URL's
 * query string is valid against /api/projects as-is.
 */

export const PATHWAYS = ["removal", "avoidance"] as const;
export const METHODS = [
  "biochar",
  "dac",
  "reforestation",
  "cookstoves",
  "soil_carbon",
  "enhanced_weathering",
] as const;
export const SORTS = ["quality", "price", "vintage"] as const;

export const DEFAULT_SORT: ProjectFilters["sort"] = "quality";
export const DEFAULT_PAGE = 1;

function oneOf<T extends string>(
  value: string | null,
  allowed: readonly T[],
): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

function intInRange(
  value: string | null,
  min: number,
  max: number,
): number | undefined {
  if (value === null || value.trim() === "") return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return undefined;
  return n;
}

function nonEmpty(value: string | null): string | undefined {
  return value !== null && value.trim() !== "" ? value : undefined;
}

export function parseFilterParams(params: URLSearchParams): ProjectFilters {
  return {
    pathway: oneOf(params.get("pathway"), PATHWAYS),
    method: oneOf(params.get("method"), METHODS),
    registry: nonEmpty(params.get("registry")),
    vintageMin: intInRange(params.get("vintageMin"), 1990, 2100),
    vintageMax: intInRange(params.get("vintageMax"), 1990, 2100),
    qualityMin: intInRange(params.get("qualityMin"), 0, 100),
    priceMaxCents: intInRange(
      params.get("priceMaxCents"),
      0,
      Number.MAX_SAFE_INTEGER,
    ),
    q: nonEmpty(params.get("q")),
    sort: oneOf(params.get("sort"), SORTS) ?? DEFAULT_SORT,
    page:
      intInRange(params.get("page"), 1, Number.MAX_SAFE_INTEGER) ??
      DEFAULT_PAGE,
  };
}

export function encodeFilterParams(filters: ProjectFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.pathway) params.set("pathway", filters.pathway);
  if (filters.method) params.set("method", filters.method);
  if (filters.registry) params.set("registry", filters.registry);
  if (filters.vintageMin !== undefined)
    params.set("vintageMin", String(filters.vintageMin));
  if (filters.vintageMax !== undefined)
    params.set("vintageMax", String(filters.vintageMax));
  if (filters.qualityMin !== undefined)
    params.set("qualityMin", String(filters.qualityMin));
  if (filters.priceMaxCents !== undefined)
    params.set("priceMaxCents", String(filters.priceMaxCents));
  if (filters.q) params.set("q", filters.q);
  if (filters.sort !== DEFAULT_SORT) params.set("sort", filters.sort);
  if (filters.page !== DEFAULT_PAGE) params.set("page", String(filters.page));
  return params;
}
