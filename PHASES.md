# klimafolio — phase specs

Seven phases. **One phase = one Claude Code session = one PR.** Each spec is
self-contained: a fresh session reading only `CLAUDE.md`, `PLAN.md`, and its
own phase section has everything it needs. No phase depends on chat history.

## How a phase runs

1. **Start a fresh Claude Code session.** First instruction: read `CLAUDE.md`,
   `PLAN.md`, and the current phase in `PHASES.md`. Nothing else.
2. **Implement** the "In scope" list in order. Respect the TDD tier stated per
   item. Small conventional commits on a branch named `phase/<n>-<slug>`.
3. **Self-review** against the phase's review checklist _and_ the global
   checklist below. Fix findings in follow-up commits (do not amend history).
4. **Open the PR** with the title given in the phase spec. PR description:
   what shipped, what was deliberately not done, review findings that were
   fixed, and anything punted (with a PLAN.md tier reference).
5. **Stop.** The author merges. The next phase starts in a new session.

### Global self-review checklist (every phase)

- [ ] `npm run lint && npm run typecheck && npm test && npm run build` all green
- [ ] Every "In scope" item done or explicitly listed as punted in the PR
- [ ] No scope creep: nothing from a later phase or higher tier snuck in
- [ ] New load-bearing decisions have an ADR in `docs/decisions.md`
- [ ] `docs/ai-workflow.md` has at least the friction log entries from this session
- [ ] No real company or registry names anywhere in the diff
- [ ] Dead code, commented-out blocks, and stray `console.log` removed
- [ ] Re-read the diff top to bottom as a reviewer would; note and fix anything
      you would flag on a teammate's PR

---

## Phase 0 — Scaffold, tooling, CI, first deploy

**Context for a fresh session:** repository contains only planning docs.
This phase creates the project skeleton and proves the pipeline end to end.
No product code.

**Objective:** a deployed hello-world with green CI and a local Postgres, so
every later phase ships to a live URL by default.

**In scope**

1. Next.js scaffold: `npx create-next-app@latest` (TypeScript, ESLint, App
   Router, `src/` directory, Tailwind); Node version pinned in `.nvmrc`.
2. TypeScript strict: `"strict": true`, `"noUncheckedIndexedAccess": true`.
3. Tailwind v4 confirmed; `src/styles/globals.css` with design tokens as CSS
   custom properties: quality band colors `--q-strong` (emerald-family),
   `--q-moderate` (amber-family), `--q-weak` (red-family), plus `--ok`,
   `--warn`, `--fail` for checks. Placeholder values fine; final in Phase 4.
4. Dependencies: `drizzle-orm`, `drizzle-kit`, `pg`, `zod`,
   `@tanstack/react-query`, `zustand`. No chart, table, or component
   libraries (CLAUDE.md invariant).
5. `docker-compose.yml`: one `postgres:16` service, port 5432, volume,
   credentials matching `.env.example` (`DATABASE_URL=postgres://klimafolio:klimafolio@localhost:5432/klimafolio`).
6. Lint/format: ESLint flat config, Prettier, `.prettierignore`; scripts
   `lint`, `format`, `typecheck`.
7. Tests: vitest + happy-dom + @testing-library/react; one trivial passing
   test proving the runner; script `test`.
8. Git hygiene: husky + lint-staged (prettier + eslint on staged files),
   commitlint with conventional config.
9. CI: `.github/workflows/ci.yml` — on push and PR: npm ci, lint, typecheck,
   test, build. (Postgres service container is added in Phase 2 when tests
   need it.)
10. Vercel: connect repo, hello-world page live; Neon Postgres project
    created and `DATABASE_URL` set in Vercel env (unused until Phase 2).
11. `README.md` stub: one-liner, quick start (clone → `npm ci` →
    `docker compose up -d` → `npm run dev`), link to PLAN.md and PHASES.md,
    and the synthetic-data disclaimer sentence.
12. ADRs 1, 2, 9 drafted in `docs/decisions.md`.

**Out of scope:** any domain code, any schema, any UI beyond the default page.

**Acceptance:** fresh clone runs with the README quick start; pushing the
branch runs CI green; the Vercel URL serves the app.

**Phase review checklist:** CI failed at least once during setup and you saw
why (proves the gates gate); no create-next-app template leftovers; lockfile
committed; `.env.example` present, `.env` gitignored.

**PR:** `chore(scaffold): next skeleton, tooling, CI, docker-compose PG, Vercel deploy`

---

## Phase 1 — Domain core (strict TDD)

**Context for a fresh session:** scaffold exists (Phase 0). This phase builds
the entire business logic as a pure TypeScript module. **Zero imports from
React, Next, Drizzle, or zod anywhere under `src/domain/`. No UI. No DB.**
Strict red-green-refactor: every behavior gets a failing test first.

**Objective:** a fully tested scoring/aggregation/checks engine another
program could use.

**Domain rules (authoritative):** all sub-scores are 0–100. `deliveryRisk`
is stored risk-side (higher = riskier); scoring uses its complement.
Overall quality = `round(0.30*additionality + 0.25*durability + 0.20*mrv +
0.15*(100 - deliveryRisk) + 0.10*coBenefits)`. Bands: `>= 75 'strong'`,
`>= 55 'moderate'`, else `'weak'`. Money is integer cents everywhere;
blended price rounds to the nearest cent. Shares are fractions 0–1.

**In scope**

1. `src/domain/types.ts`
   ```ts
   export type Pathway = "removal" | "avoidance";
   export type Method =
     | "biochar"
     | "dac"
     | "reforestation"
     | "cookstoves"
     | "soil_carbon"
     | "enhanced_weathering";
   export interface SubScores {
     additionality: number;
     durability: number;
     mrv: number;
     coBenefits: number;
     deliveryRisk: number; // all 0-100, risk-side
   }
   export interface Project {
     id: string;
     name: string;
     pathway: Pathway;
     method: Method;
     registry: string;
     country: string;
     vintage: number;
     priceCentsPerTonne: number;
     availableTonnes: number;
     sub: SubScores;
     description: string;
   }
   export interface Allocation {
     projectId: string;
     tonnes: number;
   } // >= 1
   export interface TargetProfile {
     budgetCents: number | null;
     minRemovalShare: number | null; // 0-1
     vintageMin: number | null;
     vintageMax: number | null;
     qualityFloor: number | null; // 0-100
   }
   export interface PortfolioData {
     name: string;
     target: TargetProfile;
     allocations: Allocation[];
   }
   ```
2. `src/domain/scoring.ts` — `WEIGHTS` constant (one place);
   `overallQuality(sub: SubScores): number`;
   `qualityBand(quality: number): 'strong' | 'moderate' | 'weak'`;
   `drivers(sub: SubScores): Driver[]` where
   `interface Driver { dimension: keyof SubScores; score: number;
kind: 'strength' | 'risk'; text: string }` — deterministic texts from a
   threshold table per dimension (normalized score `>= 80` → strength,
   `<= 50` → risk; deliveryRisk evaluated on its complement); result sorted
   strengths-first by score. Tests include: weights sum to 1; a known
   fixture scores to a hand-computed value; deliveryRisk inversion (risk 90
   drags quality down, risk 10 doesn't); band boundary values (75, 74, 55,
   54); drivers text stable for a fixture (snapshot-free: assert exact
   strings); every dimension can produce both kinds.
3. `src/domain/aggregates.ts` —
   `portfolioAggregates(projects: Record<string, Project>, allocations: Allocation[]): Aggregates`
   ```ts
   export interface Aggregates {
     totalTonnes: number;
     totalCostCents: number;
     blendedPriceCentsPerTonne: number | null; // null when no tonnes
     weightedQuality: number | null; // tonnage-weighted, rounded
     removalShare: number | null; // 0-1
     pathwayShares: Partial<Record<Pathway, number>>;
     methodShares: Partial<Record<Method, number>>;
     vintageRange: { min: number; max: number } | null;
     largestProjectShare: { projectId: string; share: number } | null;
   }
   ```
   Pure; unknown `projectId` in an allocation throws a `DomainError` naming
   the id. Tests: empty allocations → zeros/nulls; single project; mixed
   pathways hand-computed; weighting (100t of q80 + 300t of q60 → 65);
   unknown id throws; input not mutated (deep-freeze in test).
4. `src/domain/checks.ts` —
   `evaluatePortfolio(projects: Record<string, Project>, allocations: Allocation[], target: TargetProfile): Check[]`
   ```ts
   export interface Check {
     id:
       | "budget"
       | "removal-share"
       | "vintage-window"
       | "quality-floor"
       | "project-concentration"
       | "availability";
     label: string;
     status: "pass" | "warn" | "fail";
     message: string;
   }
   ```
   Rules: `budget` — cost over budget fail, over 90% warn; `removal-share` —
   below min fail; `vintage-window` — any allocated project outside window
   fail, message names offenders; `quality-floor` — weighted quality below
   floor fail, within 3 points above warn; `project-concentration` — largest
   project share > 0.5 warn; `availability` — any allocation exceeding
   `availableTonnes` fail, message names offenders. Null target fields omit
   their check; empty allocations → only checks derivable without tonnage
   are omitted too (return `[]`). Every rule has pass, warn (where defined),
   and fail tests with exact-message assertions for one fixture each.
5. `src/domain/index.ts` — public re-exports only.

**Out of scope:** Drizzle, zod, any component, any fetch.

**Acceptance:** `npx vitest run src/domain` green; every behavior above has
a test that fails when the behavior is broken; ADRs 3, 4, 5 written.

**Phase review checklist:** mutate a rule on purpose (flip the deliveryRisk
complement) and confirm at least one test fails, then revert; no `any` in
the module; error and check messages name the offending project ids;
`WEIGHTS` referenced from tests, not duplicated.

**PR:** `feat(domain): scoring with deterministic drivers, aggregates, target checks`

---

## Phase 2 — Schema, seed, service layer, REST API

**Context for a fresh session:** domain core exists (Phase 1) and is the only
source of business logic. This phase adds Postgres persistence and the public
REST contract. Service layer and handlers are pragmatic TDD (tests run
against the docker-compose database).

**Objective:** a seeded catalog queryable over documented REST endpoints.

**In scope**

1. `src/db/schema.ts` (Drizzle): `projects` (columns mirroring
   `Project`, sub-scores as five integer columns `sub_additionality` …
   `sub_delivery_risk`), `portfolios` (id uuid pk, `slug` unique text,
   `name`, `target` jsonb, timestamps), `portfolio_items`
   (`portfolio_id` fk cascade, `project_id` fk, `tonnes` int, composite pk).
   Indexes: `projects(pathway)`, `projects(vintage)`,
   `projects(price_cents_per_tonne)`. Migration generated via drizzle-kit
   and committed.
2. Row mappers `src/db/mappers.ts`: `rowToProject(row): Project` (and
   inverse for seeding) so the domain never sees column names.
3. Seed: `scripts/generate-seed.ts` — deterministic PRNG (mulberry32, fixed
   seed constant) generating ~80 projects across all six methods, both
   pathways, vintages 2019–2026, prices ~€4–€600/t correlated with method,
   plausible sub-score profiles per method, 4 obviously-fictional registry
   labels (invented compound names; verify by web search that none collides
   with a real registry or company; do not record real names anywhere).
   Output committed as `src/db/seed-data.json` with a top-of-file
   `_disclaimer` field ("synthetic illustrative data; any resemblance to
   real projects, companies, or registries is coincidental").
   `scripts/seed.ts` upserts it; npm scripts `db:migrate`, `db:seed`,
   `db:setup` (migrate + seed). Pragmatic test: seed file validates against
   a zod schema and round-trips through `rowToProject`.
4. `src/server/queries.ts` — the single service layer:
   ```ts
   export interface ProjectFilters {
     pathway?: Pathway; method?: Method; registry?: string;
     vintageMin?: number; vintageMax?: number; qualityMin?: number;
     priceMaxCents?: number; q?: string;
     sort: 'quality' | 'price' | 'vintage'; page: number; // pageSize 24
   }
   export interface ProjectWithScore extends Project {
     quality: number; band: 'strong' | 'moderate' | 'weak'; topDriver: string;
   }
   listProjects(filters): Promise<{ items: ProjectWithScore[]; total: number; page: number; pageSize: number }>
   getProject(id): Promise<(ProjectWithScore & { drivers: Driver[] }) | null>
   createPortfolio(data: PortfolioData): Promise<{ slug: string }>
   getPortfolio(slug): Promise<(PortfolioData & { slug: string; projects: ProjectWithScore[] }) | null>
   updatePortfolio(slug, data: PortfolioData): Promise<boolean>
   ```
   SQL-side filtering for indexed columns + ILIKE on `q` (name, country,
   method); quality filter/sort computed in TS after fetch (catalog is ~80
   rows; ADR 7 records this deliberate scale choice). Slug via
   `crypto.randomUUID()`-derived 12-char base36. Pragmatic tests against
   docker Postgres: filter combinations, quality sort order matches domain
   scoring, portfolio create→get→update round-trip, unknown slug → null.
5. Route handlers under `src/app/api/` for the five endpoints from PLAN.md,
   zod schemas in `src/server/apiSchemas.ts` (tonnes >= 1, shares 0–1,
   vintage 1990–2100, allocations non-empty on POST/PUT); invalid input →
   400 with zod issues; unknown resource → 404. Handlers contain no logic
   beyond parse → service → JSON. Pragmatic tests: one happy + one 400 per
   endpoint.
6. CI: add `postgres:16` service container; run `db:setup` before tests.
7. `docs/api.md`: every endpoint, param, and response field documented.
8. ADRs 6, 7, 8 written.

**Out of scope:** any page or component; TanStack Query; the builder.

**Acceptance:** `npm run db:setup && npm test` green locally and in CI;
`curl localhost:3000/api/projects?pathway=removal&sort=quality` returns
scored, sorted JSON.

**Phase review checklist:** domain module still has zero db/zod imports
(grep); no SQL outside `src/db` + `src/server`; seed regeneration is
byte-identical (run generator twice, diff); handler bodies are ≤ ~15 lines
each.

**PR:** `feat(api): drizzle schema, deterministic seed, service layer, REST endpoints`

---

## Phase 3 — Catalog UI

**Context for a fresh session:** REST + service layer exist (Phase 2). This
phase renders the catalog read path with Server Components. Presentational
components are untested-by-design except one smoke test; the URL filter
codec gets pragmatic tests.

**Objective:** a data-dense, filterable, shareable catalog.

**In scope**

1. `src/ui/filterParams.ts` — codec between `URLSearchParams` and
   `ProjectFilters` (defaults: sort `quality`, page 1); invalid values fall
   back to defaults, never throw. Pragmatic tests: round-trip, junk input,
   default elision (default values produce no param).
2. `/` page (RSC): parses `searchParams` via the codec, calls
   `listProjects`, renders `ProjectTable` + `FilterBar` + `Pagination`.
3. `FilterBar.client.tsx`: pathway/method/registry selects, vintage range,
   quality floor, max price, free-text `q` (debounced 300ms); every change
   writes the URL via `router.replace` (codec-encoded) — the URL is the
   single source of filter state.
4. `ProjectTable`: name, method chip, pathway, vintage, price (EUR
   formatted from cents), quality badge (band color + number + `topDriver`
   subtitle). Row links to detail.
5. `/projects/[id]` page (RSC): `getProject`; sub-score bars (Tailwind divs
   sized by percentage, labeled with dimension + value; deliveryRisk
   displayed as "delivery confidence" with the complement), full driver
   list, description, price/availability facts. 404 page for unknown id.
6. Styled loading (skeleton rows) and empty ("no projects match — clear
   filters") states; error state surfaces the message.
7. Smoke test: render `/` page component with mocked service returning two
   fixtures; assert names and quality badges appear.

**Out of scope:** the builder, portfolio persistence, any mutation.

**Acceptance:** filtering by every facet works and survives reload/share of
the URL; the same filters produce the same list through `/api/projects`;
Lighthouse a11y ≥ 95 on `/`.

**Phase review checklist:** zero business logic in components (quality and
bands arrive precomputed from the service); filter state lives only in the
URL (no useState mirroring it); keyboard-only pass over filters and rows.

**PR:** `feat(catalog): RSC catalog with URL-mapped filters and project detail`

---

## Phase 4 — Portfolio builder

**Context for a fresh session:** catalog exists (Phase 3). This phase builds
the interactive composition experience as a client island. The draft store
gets pragmatic tests; aggregates/checks math is already covered (Phase 1).

**Objective:** compose a portfolio and watch aggregates and checks respond
instantly.

**In scope**

1. `src/state/draftStore.ts` (Zustand, pragmatic tests):
   state `{ name: string; target: TargetProfile; allocations: Record<string, number>; projectCache: Record<string, ProjectWithScore> }`;
   actions `addProject(p: ProjectWithScore)` (tonnes default 1, caches the
   project), `setTonnes(projectId, tonnes)` (clamps to
   `1..availableTonnes`), `remove(projectId)`, `setTarget(patch)`,
   `reset()`, `loadFrom(portfolio)` (Phase 5 uses it; write it now).
   Tests: add/clamp/remove/reset behavior.
2. `src/hooks/useDraftInsights.ts` — derives
   `{ aggregates, checks }` by calling the domain module on every draft
   change (plain `useMemo`; no server round-trip).
3. `/build` page: left pane compact picker (TanStack Query on
   `/api/projects` with the free-text + pathway filter only, "add" buttons,
   already-added rows marked); right pane: allocation rows (name, tonnage
   input, price, per-project cost, remove), `TargetForm` (budget EUR input
   stored as cents, min removal share as %, vintage range, quality floor),
   `AggregateHeader` (total cost, blended €/t, weighted quality + band,
   removal share, pathway distribution bar, vintage range),
   `ChecksPanel` (each check: status icon + label + message; status color
   never the only signal).
4. QueryClient provider added at the layout level (first TanStack usage).
5. Finalize the design-token values from Phase 0 (band + status colors)
   with AA contrast against their backgrounds.
6. `aria-live="polite"` region announcing aggregate summary after edits
   ("Portfolio: 1,200 tonnes, 96,000 euros, quality 71, 2 checks failing").
7. Smoke test: render `/build` with a preloaded draft fixture; assert
   aggregate numbers and one failing check render.
8. Manual QA script executed and pasted into the PR: add three projects,
   set tonnage to exceed availability (availability check fails, input
   clamps), set a budget below cost (budget fails), raise it (passes),
   concentrate 60% in one project (warning appears), keyboard-only pass.
9. ADR 10 written (client-state boundaries: TanStack Query / Zustand / URL).

**Out of scope:** save/load/share (Phase 5), DELETE, optimizer.

**Acceptance:** the manual QA script passes; typing in a tonnage input
updates aggregates and checks with no perceptible lag and no network calls.

**Phase review checklist:** draft never enters the TanStack cache (ADR 10
holds — grep for `setQueryData`); all math traces into `src/domain/` (no
arithmetic on cents or shares in components beyond formatting); tokens used,
no hardcoded colors.

**PR:** `feat(builder): draft store, live aggregates, target checks panel`

---

## Phase 5 — Persistence, sharing, polish

**Context for a fresh session:** builder works locally (Phase 4). This phase
makes portfolios durable and shareable, then finishes the visual/a11y pass.

**Objective:** save, reload, share by slug, duplicate-to-edit; the app reads
as a finished tool.

**In scope**

1. Save/update: `useMutation` POST `/api/portfolios` (new) or PUT
   `.../:slug` (loaded); on create, router pushes `/build?slug=<slug>` and
   a subtle "saved" affordance shows the shareable `/p/<slug>` link.
2. Load: `/build?slug=x` fetches via TanStack Query and hydrates the draft
   through `draftStore.loadFrom`; unknown slug → inline not-found state.
3. `/p/[slug]` (RSC, read-only): portfolio name, allocation table,
   aggregate header, checks panel (server-computed via the same domain
   module — visibly identical numbers to the builder), "duplicate to edit"
   button: POSTs a copy client-side, navigates to `/build?slug=<new>`.
4. Polish pass: consistent spacing/typography, favicon + page titles,
   styled 404/error pages, empty-draft state on `/build` pointing to the
   catalog.
5. A11y pass: landmarks + headings hierarchy, focus order, focus visible
   everywhere, contrast re-check, `prefers-reduced-motion` respected on any
   transition introduced.
6. Smoke test: `/p/[slug]` page component with mocked service; assert
   read-only rendering (no inputs) and checks presence.
7. Manual QA in PR: save → open slug in a private window → duplicate →
   edit copy → original unchanged; invalid slug paths.

**Out of scope:** DELETE/history (Tier 2), auth (Tier 3), reporting export
(Tier 2).

**Acceptance:** a visitor can complete the full loop (filter → compose →
check → save → share → duplicate); server-rendered `/p/[slug]` numbers match
the builder for the same data; Lighthouse a11y ≥ 95 on `/`, `/build`,
`/p/[slug]`.

**Phase review checklist:** PUT cannot change the slug; duplicate creates a
new slug and never mutates the source; no server round-trips during
composition (network tab quiet while typing).

**PR:** `feat(share): portfolio persistence, share slugs, duplicate-to-edit, a11y polish`

---

## Phase 6 — Docs, ADR audit, v1 release

**Context for a fresh session:** the product is feature-complete for Tier 1
(Phases 0–5 merged). This phase ships the documentation as a first-class
deliverable and cuts v1. Mostly writing; code changes only if the docs pass
uncovers something small.

**Objective:** a stranger understands the project, its decisions, and its
process in ten minutes, from the repo alone.

**In scope**

1. `README.md` full version: what/why paragraph with the synthetic-data
   disclaimer, screenshot or GIF of the builder reacting to a tonnage edit,
   live URL, quick start, architecture section with a mermaid flowchart
   (browser → RSC/route handlers → `src/server/queries.ts` → Drizzle/PG;
   client islands → TanStack Query/Zustand/URL; both sides → `src/domain/`),
   tech-choices table with ADR links, repo orientation tree, Tier 2/3
   roadmap from PLAN.md.
2. `docs/decisions.md` audit: ADRs 1–10 present in Context / Decision /
   Consequences form, statuses set; add any decision made mid-build that
   lacks one (check PR descriptions for the word "decided").
3. `docs/ai-workflow.md` finalized: per-phase narrative from the incremental
   log — where AI output was wrong and how review/tests caught it, prompts
   that had to be reworded, an honest closing reflection.
4. `docs/api.md` verified against the implementation (every param
   exercised via curl while reading).
5. Housekeeping: LICENSE (MIT), repo description + topics, final Lighthouse
   and bundle-size numbers in the README.
6. **Name scrub:** grep the entire repo (including seed data and commit
   messages via `git log -p`) against a private blocklist of real carbon
   companies and registries — the blocklist itself stays outside the repo.
   Expected result: zero hits.
7. Tag `v1.0.0`; confirm the Vercel production deploy matches the tag.

**Out of scope:** new features of any kind. If the docs pass reveals a bug,
file an issue; fix only if trivial (< 15 min) and note it in the PR.

**Acceptance:** PLAN.md §7 definition of done is satisfiable by a stranger
following only the README; every Tier 1 checkbox ticked.

**Phase review checklist:** click every link in every doc; run the README
quick start verbatim in a fresh clone; read ai-workflow.md asking "would I
believe this if a candidate showed it to me" and cut anything performative.

**PR:** `docs: v1 documentation, ADR audit, name scrub, release`
