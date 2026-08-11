# klimafolio — build plan

A standalone portfolio project: compose a carbon credit portfolio you can
defend — explainable quality scores, live aggregates, and target checks over
a transparent, synthetic dataset. Next.js (App Router) + TypeScript strict +
Tailwind v4 + Drizzle + PostgreSQL, deployed to Vercel + Neon with GitHub
Actions CI.

Scope is tiered so the project is releasable at every milestone: Tier 1 is a
complete, shippable v1; Tiers 2 and 3 are follow-ups, not prerequisites.

---

## 1. Goal

1. A credible domain core (scoring rubric with deterministic drivers,
   portfolio aggregates, target checks) built strictly test-first,
   framework-free and isomorphic.
2. A real backend slice: Postgres schema and migrations, a seeded synthetic
   catalog, a documented REST contract, and Server Components reading
   through the same service layer.
3. A clean, data-dense UI: faceted catalog with URL-mapped filters, an
   interactive portfolio builder with live aggregates and pass/warn/fail
   target checks, shareable portfolios by slug.
4. The engineering process as a first-class deliverable: tiered plan, ADRs,
   CLAUDE.md working agreement, documented AI workflow, CI, early deploy.

Non-goals: production readiness; real market data; any affiliation with or
reference to real companies in the carbon space. The dataset and scoring
rubric are synthetic and illustrative, and the README says so.

## 2. Domain in one paragraph

A **project** is a carbon credit source: pathway (`removal` or `avoidance`)
with a method (biochar, DAC, reforestation, cookstoves, soil carbon,
enhanced weathering), a fictional registry label, country, vintage year,
price per tonne (integer cents), available tonnage, and five **quality
sub-scores** (additionality, durability, MRV rigor, co-benefits, delivery
risk), each 0–100. Overall quality is a weighted sum of sub-scores;
**drivers** are deterministic plain-language explanations derived from the
strongest and weakest sub-scores. A **portfolio** is a set of allocations
(project + tonnes) plus a **target profile** (budget cap, minimum removal
share, vintage window, quality floor). Aggregates are tonnage-weighted:
total cost, blended price, weighted quality, pathway and vintage
distributions. **Checks** evaluate aggregates against the target —
pass/warn/fail with explanations — plus concentration warnings when one
project or pathway dominates.

## 3. Tiers

### Tier 1 — v1 release

- [x] Scaffold: Next.js (App Router) + TS strict + Tailwind v4 + Drizzle
- [x] Tooling: ESLint (flat) + Prettier + vitest + happy-dom + lint-staged/husky + commitlint
- [x] CI: GH Actions — lint, typecheck, test, build on every push/PR
- [ ] Vercel deploy live from the first phase; Neon Postgres for hosted env;
      docker-compose Postgres for local dev and CI _(pending: Vercel import
      needs account access — the one open Tier 1 item; see PR #7)_
- [x] Domain core (pure TS, strict TDD, zero framework imports):
  - [x] types: `Project`, `SubScores`, `Allocation`, `TargetProfile`, `Portfolio`
  - [x] scoring: fixed-weight overall quality, quality bands, deterministic drivers
  - [x] aggregates: totals, blended price, weighted quality, distributions
  - [x] checks: target evaluation + concentration warnings, all with messages
- [x] DB: Drizzle schema + migrations (`projects`, `portfolios`,
      `portfolio_items`); deterministic synthetic seed (~80 projects,
      fictional registries, disclaimer)
- [x] Service layer `src/server/queries.ts`; REST route handlers with zod
      validation (`GET /api/projects`, `GET /api/projects/:id`,
      `POST /api/portfolios`, `GET/PUT /api/portfolios/:slug`)
- [x] Catalog UI: RSC list with URL-mapped filters/sort/pagination; project
      detail page with sub-score bars and drivers
- [x] Builder UI: client island — Zustand draft, live aggregates via the
      domain module, target checks panel, TanStack Query save/load
- [x] Sharing: unguessable slug, read-only `/p/[slug]`, duplicate-to-edit
- [x] Docs: README (arch diagram, quick start), `docs/decisions.md` (ADRs),
      `docs/api.md`, `CLAUDE.md`, `docs/ai-workflow.md`

### Tier 2 — follow-ups

- [ ] Retirement/reporting slice: mark tonnes retired, export a framework-style
      summary (CSV/PDF-ish print view)
- [ ] Portfolio compare (two slugs side by side)
- [ ] DELETE + edit history for portfolios
- [ ] Saved searches (named URL filter sets)

### Tier 3 — stretch

Auth/multi-user, allocation optimizer ("cheapest mix meeting the target"),
search engine behind the catalog, German i18n, real-data ingestion adapters.
Listed so cuts are deliberate and discussable, not accidental.

## 4. Build order

Detailed, self-contained phase specs live in **PHASES.md**. Workflow: one
phase = one Claude Code session = one PR. Each session reads only CLAUDE.md,
PLAN.md, and its phase spec; implements; self-reviews against the phase and
global checklists; fixes findings; opens the PR and stops. The author merges,
then starts the next phase in a fresh session.

| Phase | Work                                                             | PR              |
| ----- | ---------------------------------------------------------------- | --------------- |
| P0    | Scaffold, tooling, CI, docker-compose PG, hello-world on Vercel  | chore(scaffold) |
| P1    | Domain core, strict TDD (types → scoring → aggregates → checks)  | feat(domain)    |
| P2    | Drizzle schema + migrations + seed, service layer, REST handlers | feat(api)       |
| P3    | Catalog: RSC list, URL-mapped filters, detail page               | feat(catalog)   |
| P4    | Builder: draft store, live aggregates, checks panel              | feat(builder)   |
| P5    | Persistence + share slugs + duplicate-to-edit, polish + a11y     | feat(share)     |
| P6    | Docs, ADR audit, no-company-names grep, v1 release               | docs            |

Each phase lands green (tests, typecheck, lint, build) before the next starts.

## 5. TDD tiers

- **Strict (red-green-refactor, no exceptions):** domain core (`src/domain/`).
- **Pragmatic (test after, happy path + one edge):** service layer, route
  handlers, seed validation, the Zustand draft store, URL filter codec.
- **Untested by design:** presentational components — covered by one smoke
  test per page and manual QA. Written down here so it's a decision, not a gap.

## 6. ADRs to write (short-form Nygard)

1. Next.js App Router monolith over a separate API service — one deployable,
   RSC + route handlers cover both consumers of one service layer
2. Drizzle over Prisma — lighter, SQL-transparent, schema-as-TS
3. Domain core as pure, isomorphic TS module — testability, identical math
   on server and client
4. Quality scores computed, never stored — single rubric implementation, no
   drift between views
5. Deterministic explainability; no LLM in the scoring path — auditable
   drivers as a product property
6. REST as the public contract; RSC reads via the same internal service —
   no HTTP-to-self, no behavior divergence
7. Postgres-only search in Tier 1 (ILIKE + indexes) — search-engine
   migration path documented, not built
8. Slug-as-capability sharing; no auth in Tier 1
9. Vercel + Neon + GitHub Actions; docker-compose Postgres for local/CI
10. Client-state boundaries: TanStack Query (server state) / Zustand (draft)
    / URL (filters) — the draft never lives in the query cache

## 7. Definition of done (Tier 1)

Fresh clone → `npm ci && docker compose up -d && npm run db:setup &&
npm run dev` works; CI green; Vercel URL live; a visitor can filter the
catalog, open a project, compose a portfolio, watch target checks flip,
save, and share a slug; every domain behavior has a test that fails when
the behavior is broken; docs read in under ten minutes; a grep for real
company names comes back empty.
