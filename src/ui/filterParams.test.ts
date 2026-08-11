import { describe, expect, test } from "vitest";

import type { ProjectFilters } from "../server/queries";
import { encodeFilterParams, parseFilterParams } from "./filterParams";

describe("parseFilterParams", () => {
  test("empty params produce defaults only", () => {
    expect(parseFilterParams(new URLSearchParams())).toEqual({
      pathway: undefined,
      method: undefined,
      registry: undefined,
      vintageMin: undefined,
      vintageMax: undefined,
      qualityMin: undefined,
      priceMaxCents: undefined,
      q: undefined,
      sort: "quality",
      page: 1,
    });
  });

  test("junk input falls back to defaults without throwing", () => {
    const params = new URLSearchParams({
      pathway: "sideways",
      method: "alchemy",
      vintageMin: "not-a-year",
      vintageMax: "1200",
      qualityMin: "142",
      priceMaxCents: "-5",
      sort: "vibes",
      page: "0",
      q: "   ",
    });
    expect(parseFilterParams(params)).toEqual({
      pathway: undefined,
      method: undefined,
      registry: undefined,
      vintageMin: undefined,
      vintageMax: undefined,
      qualityMin: undefined,
      priceMaxCents: undefined,
      q: undefined,
      sort: "quality",
      page: 1,
    });
  });

  test("fractional numbers are rejected as invalid", () => {
    const params = new URLSearchParams({ qualityMin: "70.5", page: "2.5" });
    const filters = parseFilterParams(params);
    expect(filters.qualityMin).toBeUndefined();
    expect(filters.page).toBe(1);
  });
});

describe("encodeFilterParams", () => {
  test("defaults are elided entirely", () => {
    const encoded = encodeFilterParams(
      parseFilterParams(new URLSearchParams()),
    );
    expect(encoded.toString()).toBe("");
  });

  test("full filters round-trip through encode and parse", () => {
    const filters: ProjectFilters = {
      pathway: "removal",
      method: "biochar",
      registry: "Quillmara Carbon Registry",
      vintageMin: 2020,
      vintageMax: 2028,
      qualityMin: 60,
      priceMaxCents: 20000,
      q: "finland",
      sort: "price",
      page: 3,
    };
    expect(parseFilterParams(encodeFilterParams(filters))).toEqual(filters);
  });
});
