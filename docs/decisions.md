# Architecture decision records

Short-form Nygard ADRs (Status / Context / Decision / Consequences).
Numbering follows PLAN.md §6; records are appended in the phase that makes
the decision load-bearing. All ten are Accepted; none have been superseded
during the build.

## ADR 1 — Next.js App Router monolith over a separate API service

**Status.** Accepted (Phase 0).

**Context.** The app has two consumers of the same reads: Server Components
rendering the catalog, and a public REST API. A separate backend service
would mean two deployables, duplicated types, and network hops between them.

**Decision.** One Next.js (App Router) deployable. RSC pages and REST route
handlers both call one internal service layer (`src/server/queries.ts`);
there is no HTTP-to-self.

**Consequences.** One repo, one deploy, shared TypeScript types end to end.
The REST contract stays honest because handlers and pages exercise the same
functions. Trade-off: the API scales with the web app, not independently —
acceptable for a portfolio-scale project, and documented rather than solved.

## ADR 2 — Drizzle over Prisma

**Status.** Accepted (Phase 0).

**Context.** We need a typed Postgres client with committed, reviewable
migrations. Candidates: Prisma (schema DSL, generated client, larger
runtime) and Drizzle (schema as TypeScript, SQL-transparent queries, thin
runtime over `pg`).

**Decision.** Drizzle ORM with `drizzle-kit` migrations.

**Consequences.** Schema lives in TypeScript next to the code that uses it;
generated SQL migrations are committed artifacts; queries stay close to SQL,
which suits a project whose reviewers should be able to audit every read.
Trade-off: fewer batteries than Prisma (no generated CRUD client, less
tooling), accepted because the query surface is small and explicit.

## ADR 3 — Domain core as a pure, isomorphic TypeScript module

**Status.** Accepted (Phase 1).

**Context.** Scoring, aggregation, and target checks are needed in two
places: on the server (seed validation, REST responses, Server Components)
and in the browser (live recomputation as the user edits an allocation
draft). Implementing them twice, or coupling them to a framework, invites
drift and makes the math hard to test.

**Decision.** All business logic lives in `src/domain/` as pure TypeScript
with zero imports from React, Next, Drizzle, or zod. Inputs and outputs are
plain data; the only error surface is `DomainError`. The module is built
strictly test-first.

**Consequences.** The same functions run identically on server and client,
so live UI aggregates can never disagree with persisted ones. Tests run in
milliseconds with no mocks. Trade-off: the domain cannot enforce its own
input validity (that is zod's job at the boundaries, Phase 2) — accepted,
and documented in the function contracts.

## ADR 4 — Quality scores computed, never stored

**Status.** Accepted (Phase 1).

**Context.** Overall quality is derived from five sub-scores by a fixed
rubric. Storing the derived number in the database would create two sources
of truth and a migration every time the rubric changes.

**Decision.** Only sub-scores are stored. Overall quality, bands, and
drivers are computed on demand through `src/domain/scoring.ts`, the single
rubric implementation (`WEIGHTS` lives in exactly one place).

**Consequences.** No drift between catalog, detail, and builder views; a
rubric change is one code change plus its tests. Trade-off: quality cannot
be filtered or sorted in SQL without recomputation — acceptable at ~80
seeded projects, revisit if the catalog ever needs DB-side ranking.

## ADR 5 — Deterministic explainability; no LLM in the scoring path

**Status.** Accepted (Phase 1).

**Context.** Each project shows plain-language "drivers" explaining its
strongest and weakest dimensions. Generating these with an LLM would make
explanations non-reproducible, unauditable, and a runtime dependency.

**Decision.** Drivers are derived from a fixed threshold table: normalized
score ≥ 80 yields a strength, ≤ 50 a risk, with exact texts keyed by
dimension and kind, sorted strengths-first. Tests assert the exact strings.

**Consequences.** Identical inputs always produce identical explanations,
which is a product property (auditability), not a limitation. Texts are
versioned in git like code. Trade-off: less fluent prose than generated
text — deliberate for a tool whose claims must be defensible.

## ADR 6 — REST as the public contract; RSC reads via the same internal service

**Status.** Accepted (Phase 2).

**Context.** The catalog and portfolios are consumed two ways: by Server
Components rendering pages, and by clients of the documented REST API. If
pages fetched from the API over HTTP, every server render would pay a
network hop to itself; if the two paths diverged into separate query code,
their behavior would drift.

**Decision.** The five REST endpoints under `src/app/api/` are the public
contract, documented in `docs/api.md`. Internally they are thin: zod-parse →
`src/server/queries.ts` → JSON. Server Components call the same
`queries.ts` functions directly; nothing in the app makes HTTP requests to
itself.

**Consequences.** One implementation serves both consumers, so the REST
responses and server-rendered pages can never disagree. Handlers stay ≤ ~15
lines and testable by direct invocation. Trade-off: the REST layer exposes
whatever shape `queries.ts` returns, so service-layer changes are contract
changes — accepted, and guarded by handler tests and `docs/api.md`.

## ADR 7 — Postgres-only search and TS-side quality ranking in Tier 1

**Status.** Accepted (Phase 2).

**Context.** The catalog is ~80 seeded rows. Free-text search could use a
search engine, and quality filtering/sorting could be pushed into SQL by
storing computed scores (rejected in ADR 4) or duplicating the rubric in
SQL (drift risk).

**Decision.** SQL narrows on indexed columns (`pathway`, `vintage`,
`price_cents_per_tonne`) plus equality and `ILIKE` matches; the service
layer then computes quality via the domain module and applies the quality
filter, all sorting, and pagination in TypeScript on the narrowed result.

**Consequences.** One rubric implementation, zero extra infrastructure, and
correctness is easy to test (sort order is asserted against domain scoring).
Trade-off: this does not scale past a few thousand rows — the documented
migration path is DB-side ranking or a search engine (PLAN.md Tier 3),
deliberately not built now.

## ADR 8 — Slug-as-capability sharing; no auth in Tier 1

**Status.** Accepted (Phase 2).

**Context.** Visitors save and share portfolios, but Tier 1 has no accounts.
Sharing needs an identifier that is easy to pass around yet not enumerable.

**Decision.** Each portfolio gets an unguessable 12-character base36 slug
derived from `crypto.randomUUID()` at creation. Knowing the slug is the
capability: `GET`/`PUT /api/portfolios/:slug` and the read-only share page
operate on it. Slugs never change on update.

**Consequences.** Sharing is one URL with no login friction; ~62 bits of
randomness makes guessing impractical. Trade-off: anyone with the link can
edit via PUT until auth lands (Tier 3), and leaked links cannot be revoked —
acceptable for synthetic portfolio data, and stated in the docs.

## ADR 9 — Vercel + Neon + GitHub Actions; docker-compose Postgres for local/CI

**Status.** Accepted (Phase 0).

**Context.** The project should be live from Phase 0 so every later phase
ships to a URL, but tests and local dev must never depend on a cloud
database.

**Decision.** Host on Vercel with Neon Postgres for the deployed
environment. GitHub Actions runs lint, typecheck, tests, and build on every
push and PR. Local dev and CI use the repo's docker-compose `postgres:16`;
the CI Postgres service container is added in Phase 2 when tests first need
a database.

**Consequences.** Deploys are continuous and free-tier friendly; the hosted
database is a Vercel env var (`DATABASE_URL`), never referenced by tests.
Trade-off: two Postgres environments (Neon and container) could drift —
mitigated by pinning Postgres 16 in both and keeping migrations as the only
schema source.

## ADR 10 — Client-state boundaries: TanStack Query / Zustand / URL

**Status.** Accepted (Phase 4).

**Context.** The builder mixes three kinds of client state with different
lifetimes: server data (the project catalog), the local allocation draft
(edited on every keystroke, recomputed synchronously through the domain
module), and catalog filter/sort/page state (which should be shareable via
links). One store for all three couples caching, undoable local edits, and
navigation into a single lifecycle.

**Decision.** Each kind of state has exactly one owner. TanStack Query owns
server state (fetching, caching, retries — the builder's picker and every
future mutation). Zustand owns the allocation draft
(`src/state/draftStore.ts`): synchronous updates so aggregates and checks
recompute per keystroke with no cache round-trip. The URL owns catalog
filter/sort/pagination state. The draft never enters the query cache — no
`setQueryData` anywhere; saving a draft (Phase 5) is a mutation that
promotes it to server state, after which it is fetched back like any other
server data.

**Consequences.** Recomputation latency is bounded by pure TS math, not
network or cache invalidation; the draft survives catalog refetches
untouched; filter links stay shareable. Trade-off: project data is
duplicated while drafting (query cache + `projectCache` in the draft), the
price of keeping the draft self-contained; the duplication is bounded by
draft size and disappears on save or reset.
