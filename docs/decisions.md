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
