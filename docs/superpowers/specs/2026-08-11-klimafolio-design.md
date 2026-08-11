# klimafolio — design spec

**Date:** 2026-08-11
**Status:** approved design, pre-implementation
**Type:** standalone portfolio project. The process is a deliverable: this repo
will be read by senior engineers as evidence of how its author works.

## 1. What and why

**klimafolio** — compose a carbon credit portfolio you can defend: explainable
quality scores, live aggregates, and target checks over a transparent,
synthetic dataset.

A full-stack TypeScript project on Next.js (App Router), Node.js route
handlers, PostgreSQL, Tailwind v4, deployed to Vercel + Neon with GitHub
Actions CI. Built with the same documented process as the author's prior
project taktboard: tiered plan, self-contained phases (one phase = one
session = one PR), strict-TDD domain core, ADRs, incremental AI-workflow log.

**Non-goals:** production readiness; real market data; any affiliation with
real companies in the carbon space. The README states openly that the dataset
and scoring rubric are synthetic and illustrative.

**Hard rule:** no real company or registry names appear anywhere in the repo:
code, docs, seed data, commits. Registry labels in seed data are invented and
carry a "synthetic; any resemblance coincidental" note. Enforced by a grep
check in the final phase.

## 2. Domain in one paragraph

A **project** is a carbon credit source: pathway (`removal` or `avoidance`,
with a method such as biochar, DAC, reforestation, cookstoves), an invented
registry label, country, vintage year, price per tonne, available tonnage,
and five **quality sub-scores** (additionality, durability, MRV rigor,
co-benefits, delivery risk), each 0-100. A project's **overall quality** is a
weighted sum of its sub-scores; its **drivers** are deterministic
plain-language explanations derived from its strongest and weakest sub-scores.
A **portfolio** is a set of allocations (project + tonnes). Portfolio
**aggregates** are tonnage-weighted: blended price per tonne, weighted
quality, pathway and vintage distributions, total cost. A **target profile**
(budget cap, minimum removal share, vintage window, quality floor) produces
**checks**: pass/warn/fail, each with an explanation, plus concentration
warnings when a single project or pathway exceeds a threshold. All of this is
pure math over plain data.

## 3. Scoring rubric

- Fixed weights in one constants module: additionality 30%, durability 25%,
  MRV rigor 20%, delivery risk 15%, co-benefits 10%. Changing scoring
  philosophy is a one-file change (ADR).
- Drivers are threshold-derived deterministic text (e.g. "Durability 92:
  engineered storage with century-scale permanence"). **No LLM in the scoring
  path**: explainability here means deterministic and auditable (ADR).
- Overall quality is **computed, never stored** (ADR): one rubric
  implementation serves list, detail, and portfolio views; no drift.

## 4. Architecture

One Next.js repo (App Router, TypeScript strict). Four layers, hard
boundaries:

1. **`src/domain/`** — pure TS, zero imports from React/Next/Drizzle: types,
   scoring + drivers, aggregates, target checks. Strict TDD. Isomorphic: the
   same module computes aggregates on the server and live in the browser.
2. **`src/db/`** — Drizzle schema, migrations, checked-in synthetic seed
   (~80 projects). Drizzle over Prisma: lighter, SQL-transparent,
   schema-as-TS (ADR).
3. **`src/server/queries.ts`** — single internal service layer over db +
   domain. Two consumers:
   - **REST route handlers** (`src/app/api/…`): the public contract,
     zod-validated input, thin.
   - **Server Components**: read through the service directly (no
     HTTP-to-self). REST is the outside contract; RSC shares the same
     service so behavior cannot diverge (ADR).
4. **Client islands** — the builder. State split (ADR):

   | State                                     | Owner          | Why                                                 |
   | ----------------------------------------- | -------------- | --------------------------------------------------- |
   | Server state (projects, saved portfolios) | TanStack Query | caching, mutations, load/error states               |
   | Local allocation draft                    | Zustand        | synchronous; instant domain recompute per keystroke |
   | Filters/sort/pagination                   | URL            | shareable, bookmarkable                             |

   The draft is not server state until saved; save is one mutation that
   promotes it.

## 5. Data model (PostgreSQL)

- **`projects`** — id, name, pathway (`removal | avoidance`), method,
  registry_label (invented), country, vintage (year int),
  price_cents_per_tonne (int), available_tonnes (int), sub_additionality,
  sub_durability, sub_mrv, sub_co_benefits, sub_delivery_risk (ints 0-100),
  description (short text).
- **`portfolios`** — id, slug (unguessable, unique), name, target (jsonb:
  budget_cents, min_removal_share, vintage_min, vintage_max, quality_floor),
  created_at, updated_at.
- **`portfolio_items`** — (portfolio_id, project_id) PK, tonnes (int >= 1).

No auth in Tier 1: the slug is the capability (ADR). Local dev Postgres via
docker-compose; hosted via Neon.

## 6. REST contract (Tier 1)

- `GET /api/projects` — filters: pathway, method, registry, vintageMin/Max,
  qualityMin, priceMax, free-text `q`; sort: quality | price | vintage;
  pagination. Implementation: Postgres ILIKE + indexed filters. Deliberately
  no search engine in Tier 1 (ADR records the trade and migration path).
- `GET /api/projects/:id` — detail incl. computed score + drivers.
- `POST /api/portfolios` → `{slug}`
- `GET /api/portfolios/:slug`
- `PUT /api/portfolios/:slug` — replace allocations/target.
- No DELETE in Tier 1 (Tier 2). Contract documented field-by-field in
  `docs/api.md`.

## 7. UI (Tier 1)

- **`/` Catalog** — data-dense project list: name, method chip, pathway,
  vintage, price/t, quality badge with top driver as subtitle. Filter bar
  fully URL-mapped; sort; pagination.
- **`/projects/[id]` Detail** — sub-score bars, full driver list,
  description, add-to-portfolio.
- **`/build` Builder** — left: compact catalog picker; right: allocation
  rows with tonnage inputs, live aggregate header (total cost, blended
  price/t, weighted quality, pathway/vintage distribution bars), target
  checks list (pass/warn/fail with explanations). All recomputation local
  via the domain module.
- **`/p/[slug]` Shared view** — read-only; "duplicate to edit" creates a
  copy.

Design rules: Tailwind v4 utilities + tokens only; quality-band colors never
the only signal (badge always carries the number); styled loading/empty/error
states; visible focus; `aria-live` announcing aggregate changes.

## 8. Process

Replicates the taktboard method:

- **CLAUDE.md** working agreement: one phase per session; TDD tiers
  non-negotiable; small conventional commits; ADR before load-bearing
  choices; incremental `docs/ai-workflow.md` friction log; the
  no-real-company-names rule.
- **PLAN.md**: goal, domain paragraph, tiers, build order, TDD tiers, ADR
  list, definition of done.
- **PHASES.md**: 7 self-contained phase specs with global + per-phase review
  checklists and pre-specified PR titles.

| Phase | Work                                                                                                                                 | PR              |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| P0    | Scaffold: Next + TS strict + Tailwind v4 + Drizzle + vitest + GH Actions CI + Vercel/Neon hello-world live + docker-compose Postgres | chore(scaffold) |
| P1    | Domain core, strict TDD: types, scoring + drivers, aggregates, target checks                                                         | feat(domain)    |
| P2    | DB schema, migrations, seed (~80 synthetic projects), service layer, REST handlers with zod                                          | feat(api)       |
| P3    | Catalog: RSC list, URL-mapped filters, detail page                                                                                   | feat(catalog)   |
| P4    | Builder: client island, Zustand draft, live aggregates, checks UI                                                                    | feat(builder)   |
| P5    | Persistence + share slugs + duplicate-to-edit; polish + a11y pass                                                                    | feat(share)     |
| P6    | Docs, ADR audit, ai-workflow finalize, no-company-names grep, v1 tag                                                                 | docs            |

**TDD tiers:** strict (red-green-refactor) = `src/domain/`; pragmatic (test
after, happy path + one edge) = service layer, route handlers, seed
validation; untested-by-design = presentational components (one smoke test
per page), stated so it is a decision, not a gap.

**ADRs planned (~10, Nygard format):**

1. Next.js App Router monolith over separate API service
2. Drizzle over Prisma
3. Domain core as pure, isomorphic TS module
4. Quality scores computed, never stored
5. Deterministic explainability; no LLM in the scoring path
6. REST as public contract; RSC reads via the same internal service
7. Postgres-only search in Tier 1; search-engine migration path
8. Slug-as-capability sharing; no auth in Tier 1
9. Vercel + Neon + GitHub Actions
10. Client-state boundaries: TanStack Query / Zustand / URL split

## 9. Tiers

- **Tier 1 (v1):** everything above.
- **Tier 2:** retirement/reporting export, portfolio compare, DELETE +
  edit-history, saved searches.
- **Tier 3:** auth/multi-user, allocation optimizer ("cheapest mix meeting
  the target"), search engine, German i18n, real-data ingestion adapters.

## 10. Definition of done (Tier 1)

Fresh clone runs with two commands plus `docker compose up`; CI green on
every push/PR; live Vercel URL; a visitor can filter the catalog, open a
project, compose a portfolio, watch target checks flip, save, and share a
slug; every domain behavior has a test that fails when the behavior is
broken; docs read in under ten minutes; grep for real company names comes
back empty.
