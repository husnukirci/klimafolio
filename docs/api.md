# REST API

The public contract for the klimafolio catalog and portfolios. All
responses are JSON. Server Components read through the same service layer
(`src/server/queries.ts`) — see ADR 6.

Base URL: the deployed origin, or `http://localhost:3000` in dev.

## Conventions

- Money is integer cents (`priceCentsPerTonne`, `budgetCents`); formatting
  to EUR is a client concern.
- Shares are fractions `0–1`; scores and quality are integers `0–100`.
- Validation errors return `400` with `{ "error": "invalid request",
"issues": [...] }` where `issues` is the zod issue list (each entry has
  `path`, `code`, `message`).
- Unknown resources return `404` with `{ "error": "not found" }`.

## Project shape

Every project in a response carries the stored fields plus computed scoring:

| Field                | Type   | Notes                                                                                                                          |
| -------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `id`                 | string | e.g. `prj-042`                                                                                                                 |
| `name`               | string |                                                                                                                                |
| `pathway`            | string | `removal` \| `avoidance`                                                                                                       |
| `method`             | string | `biochar`, `dac`, `reforestation`, `cookstoves`, `soil_carbon`, `enhanced_weathering`                                          |
| `registry`           | string | fictional registry label                                                                                                       |
| `country`            | string |                                                                                                                                |
| `vintage`            | number | year                                                                                                                           |
| `priceCentsPerTonne` | number | integer cents                                                                                                                  |
| `availableTonnes`    | number |                                                                                                                                |
| `sub`                | object | `additionality`, `durability`, `mrv`, `coBenefits`, `deliveryRisk`, each 0–100 (`deliveryRisk` is risk-side: higher = riskier) |
| `description`        | string |                                                                                                                                |
| `quality`            | number | computed overall quality, 0–100                                                                                                |
| `band`               | string | `strong` (≥ 75) \| `moderate` (≥ 55) \| `weak`                                                                                 |
| `topDriver`          | string | first driver text; `""` when no sub-score crosses a driver threshold                                                           |

## `GET /api/projects`

Lists the catalog, filtered, sorted, and paginated. All parameters are
optional query strings.

| Param           | Type   | Constraints                                                    |
| --------------- | ------ | -------------------------------------------------------------- |
| `pathway`       | string | `removal` \| `avoidance`                                       |
| `method`        | string | one of the six methods                                         |
| `registry`      | string | exact match                                                    |
| `vintageMin`    | int    | 1990–2100                                                      |
| `vintageMax`    | int    | 1990–2100                                                      |
| `qualityMin`    | int    | 0–100, applied to computed quality                             |
| `priceMaxCents` | int    | ≥ 0                                                            |
| `q`             | string | case-insensitive substring over name, country, method          |
| `sort`          | string | `quality` (default, desc) \| `price` (asc) \| `vintage` (desc) |
| `page`          | int    | ≥ 1, default 1; page size is fixed at 24                       |

Response `200`:

```json
{ "items": [Project, ...], "total": 37, "page": 1, "pageSize": 24 }
```

`total` counts all matches after filtering, not just the returned page.

Example:

```
curl 'localhost:3000/api/projects?pathway=removal&method=dac&sort=price&qualityMin=70'
```

## `GET /api/projects/:id`

Response `200`: the project shape above plus `drivers`, the full list of
deterministic explanations:

```json
{ ..., "drivers": [{ "dimension": "durability", "score": 94, "kind": "strength", "text": "..." }] }
```

`404` when the id is unknown.

## Portfolio body (POST / PUT)

```json
{
  "name": "My mix",
  "target": {
    "budgetCents": 5000000,
    "minRemovalShare": 0.5,
    "vintageMin": 2020,
    "vintageMax": 2026,
    "qualityFloor": 60
  },
  "allocations": [{ "projectId": "prj-001", "tonnes": 100 }]
}
```

- `name`: 1–200 characters.
- `target` is required but may be `{}`. Its fields are each nullable and may
  be omitted (treated as `null` = no target for that check). `budgetCents`
  int ≥ 0; `minRemovalShare` 0–1; vintages 1990–2100; `qualityFloor` 0–100.
- `allocations`: non-empty; `tonnes` integer ≥ 1. An unknown `projectId`
  returns `400` with `{ "error": "unknown projectId: <id>" }`.

## `POST /api/portfolios`

Creates a portfolio. Response `201`:

```json
{ "slug": "3f9k2m7q1x0z" }
```

The slug is the sharing capability (ADR 8): unguessable, stable for the
portfolio's lifetime.

## `GET /api/portfolios/:slug`

Response `200`:

```json
{
  "slug": "3f9k2m7q1x0z",
  "name": "My mix",
  "target": { ... },
  "allocations": [{ "projectId": "prj-001", "tonnes": 100 }],
  "projects": [Project, ...]
}
```

`projects` contains the scored project for every allocation, so a client
can recompute aggregates and checks with the domain module without further
requests. `404` when the slug is unknown.

## `PUT /api/portfolios/:slug`

Replaces `name`, `target`, and `allocations` for the portfolio. The slug
itself never changes. Same body and validation as POST.

Response `200`: `{ "slug": "3f9k2m7q1x0z" }` — `404` unknown slug, `400`
invalid body.
