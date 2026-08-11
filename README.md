# klimafolio

Compose a carbon credit portfolio you can defend — explainable quality
scores, live aggregates, and pass/warn/fail target checks over a
transparent, synthetic dataset.

Every project in the catalog carries five quality sub-scores; overall
quality is a fixed-weight rubric and the plain-language "drivers" that
explain it are deterministic — same inputs, same explanation, no LLM in the
scoring path. Build a portfolio, watch tonnage-weighted aggregates and
target checks recompute on every keystroke, save it, and share it by an
unguessable slug.

> **Disclaimer:** all projects, registries, and market data in this
> repository are synthetic and illustrative; any resemblance to real
> companies, registries, or projects is coincidental. The scoring rubric is
> a demonstration artifact, not investment guidance.

**Live demo:** [klimafolio-two.vercel.app](https://klimafolio-two.vercel.app) — Vercel + Neon Postgres.

![The portfolio builder: a project picker on the left; on the right, live
aggregates (4,000 t, €831,724, blended €207.93/t, weighted quality 77),
three allocations with editable tonnages, a target profile, and a checks
panel mixing pass, warn, and fail with plain-language
explanations.](docs/screenshots/builder.png)

Editing any tonnage or target field recomputes the aggregates and every
check synchronously — the same domain module that computed them on the
server when the page loaded.

## Quick start

```sh
git clone https://github.com/husnukirci/klimafolio && cd klimafolio
npm ci
cp .env.example .env
docker compose up -d      # local Postgres 16
npm run db:setup          # migrations + deterministic synthetic seed (80 projects)
npm run dev               # http://localhost:3000
```

## Architecture

One Next.js (App Router) deployable. Server Components and REST route
handlers are two thin consumers of the same service layer; all business
logic lives in a pure, framework-free domain module that runs identically
on server and client.

```mermaid
flowchart TB
    B[Browser]

    subgraph next [Next.js App Router]
        RSC[Server Components<br/>catalog, detail, share page]
        API[REST route handlers<br/>zod parse → service → JSON]
        Q["src/server/queries.ts<br/>(service layer)"]
    end

    subgraph client [Client islands]
        TQ[TanStack Query<br/>server state]
        ZU[Zustand<br/>allocation draft]
        URL[URL<br/>filter/sort/page state]
    end

    D["src/domain/<br/>scoring · aggregates · checks<br/>(pure TS, zero framework imports)"]
    PG[(Postgres<br/>via Drizzle)]

    B --> RSC
    B --> client
    TQ --> API
    RSC --> Q
    API --> Q
    Q --> PG
    Q --> D
    ZU --> D
```

State ownership is fixed (ADR 10): TanStack Query owns server state,
Zustand owns the local allocation draft, the URL owns catalog filter state
— the draft never enters the query cache.

## Tech choices

Each load-bearing choice has a full ADR in
[docs/decisions.md](docs/decisions.md).

| Choice                                               | Why (short)                                             | ADR                                                                                               |
| ---------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Next.js App Router monolith, no separate API service | one deployable; RSC + REST share one service layer      | [1](docs/decisions.md#adr-1--nextjs-app-router-monolith-over-a-separate-api-service)              |
| Drizzle over Prisma                                  | schema as TS, SQL-transparent, committed migrations     | [2](docs/decisions.md#adr-2--drizzle-over-prisma)                                                 |
| Pure isomorphic domain module                        | identical math on server and client, millisecond tests  | [3](docs/decisions.md#adr-3--domain-core-as-a-pure-isomorphic-typescript-module)                  |
| Quality computed, never stored                       | one rubric implementation, no drift                     | [4](docs/decisions.md#adr-4--quality-scores-computed-never-stored)                                |
| Deterministic drivers, no LLM in scoring             | auditable explanations as a product property            | [5](docs/decisions.md#adr-5--deterministic-explainability-no-llm-in-the-scoring-path)             |
| REST public contract, RSC reads internal             | no HTTP-to-self, no behavior divergence                 | [6](docs/decisions.md#adr-6--rest-as-the-public-contract-rsc-reads-via-the-same-internal-service) |
| Postgres-only search, TS-side quality ranking        | zero extra infra at ~80 rows; migration path documented | [7](docs/decisions.md#adr-7--postgres-only-search-and-ts-side-quality-ranking-in-tier-1)          |
| Slug-as-capability sharing, no auth                  | one-URL sharing, ~62 bits of randomness                 | [8](docs/decisions.md#adr-8--slug-as-capability-sharing-no-auth-in-tier-1)                        |
| Vercel + Neon; docker-compose Postgres for local/CI  | live from Phase 0; tests never touch a cloud DB         | [9](docs/decisions.md#adr-9--vercel--neon--github-actions-docker-compose-postgres-for-localci)    |
| TanStack Query / Zustand / URL state split           | each kind of client state has exactly one owner         | [10](docs/decisions.md#adr-10--client-state-boundaries-tanstack-query--zustand--url)              |

## Repo orientation

```
src/
  domain/       pure TS core: scoring, aggregates, checks (strict TDD)
  db/           Drizzle schema, committed migrations, row mappers
  server/       queries.ts service layer, zod API schemas, http helpers
  app/          App Router: (catalog)/ list + detail, build/, p/[slug],
                api/ REST route handlers
  state/        Zustand allocation draft store
  ui/           presentational components + URL filter codec
  hooks/        client hooks
scripts/        deterministic seed generator + seed runner
docs/           decisions.md (ADRs), api.md (REST contract),
                ai-workflow.md (how this was built with AI)
PLAN.md         goals, tiers, build order
PHASES.md       self-contained per-phase specs
```

## Scripts

| Script              | What it does                       |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Dev server                         |
| `npm test`          | Vitest (happy-dom; DB tests: node) |
| `npm run lint`      | ESLint (flat config)               |
| `npm run typecheck` | `next typegen && tsc --noEmit`     |
| `npm run format`    | Prettier over the tree             |
| `npm run build`     | Production build                   |
| `npm run db:setup`  | Migrate + seed the local database  |

## Numbers (v1.0.0, local production build)

- Lighthouse, desktop preset: **100 / 100 / 100 / 100**
  (performance / accessibility / best practices / SEO) on both the catalog
  and the builder.
- Lighthouse, default mobile throttling: catalog **96** performance, builder
  **78** (client island fetching the picker catalog); accessibility, best
  practices, and SEO stay **100** everywhere.
- First load per route (JS + CSS, gzipped): **~190 kB** across catalog,
  builder, and detail — no chart libraries; distribution bars are
  Tailwind-styled divs.
- 88 tests across 13 files, ~700 ms wall clock.

## Roadmap (deliberate cuts, not accidents)

Tier 1 (this release) is a complete v1. From [PLAN.md](PLAN.md):

- **Tier 2:** retirement/reporting slice (mark tonnes retired, exportable
  summary), portfolio compare (two slugs side by side), DELETE + edit
  history, saved searches.
- **Tier 3:** auth/multi-user, allocation optimizer ("cheapest mix meeting
  the target"), search engine behind the catalog, German i18n, real-data
  ingestion adapters.

## More

- [PLAN.md](PLAN.md) — goals, tiers, build order
- [PHASES.md](PHASES.md) — self-contained phase specs
- [docs/api.md](docs/api.md) — the REST contract (verified by curl at v1)
- [docs/decisions.md](docs/decisions.md) — architecture decision records
- [docs/ai-workflow.md](docs/ai-workflow.md) — how this was pair-built with
  AI: per-phase friction log and an honest reflection

## License

[MIT](LICENSE)
