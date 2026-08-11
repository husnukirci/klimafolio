# Architecture decision records

Short-form Nygard ADRs. Numbering follows PLAN.md §6; records are appended
in the phase that makes the decision load-bearing.

## ADR 1 — Next.js App Router monolith over a separate API service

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

## ADR 9 — Vercel + Neon + GitHub Actions; docker-compose Postgres for local/CI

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
