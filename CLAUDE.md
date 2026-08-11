# CLAUDE.md — working agreement for klimafolio

You are pair-building a standalone portfolio project. The process is a
deliverable: this repo will be read by senior engineers as evidence of how
its author works. Optimize for legibility over cleverness.

## Ground rules

1. **Follow PLAN.md and PHASES.md.** One phase per session: read CLAUDE.md,
   PLAN.md, and the current phase spec only. Work the phase's "In scope"
   list in order, self-review against its checklists, fix findings, open the
   phase's PR, and stop. Never start the next phase in the same session.
   Never silently expand scope; propose Tier 2/3 items, don't build them.
2. **TDD tiers are non-negotiable.** Everything in `src/domain/` is strict
   red-green-refactor: write the failing test first, show it fail, make it
   pass, refactor. The service layer, route handlers, and seed validation
   get tests after (happy path + one edge). Presentational components are
   covered by one smoke test per page and manual QA.
3. **Small conventional commits.** One logical change per commit,
   `type(scope): subject` (commitlint style). The git history is an artifact.
4. **ADR before load-bearing choice.** Any decision that would be expensive
   to reverse gets a short entry in `docs/decisions.md` (Nygard format:
   Context / Decision / Consequences) in the same commit.
5. **Log AI friction.** When a suggestion is wrong, when tests catch a
   generated bug, when a prompt had to be reworded — append one line to
   `docs/ai-workflow.md`. Written incrementally, never reconstructed.
6. **No real company or registry names, anywhere.** Not in code, seed data,
   docs, comments, or commit messages. Registry labels are obviously
   fictional compounds and the seed carries a "synthetic; any resemblance
   coincidental" note. The carbon market is described generically.

## Tech invariants

- Next.js App Router, TypeScript strict (`"strict": true`,
  `"noUncheckedIndexedAccess": true`). No `any`, no non-null assertions
  without a comment.
- Domain logic lives in `src/domain/` as pure TS with **zero imports from
  React, Next, Drizzle, or zod**. It runs identically on server and client.
- Reads for Server Components and REST handlers both go through
  `src/server/queries.ts`. Route handlers stay thin: zod-parse → service →
  JSON. No business logic in handlers or components.
- State split is fixed: TanStack Query owns server state, Zustand owns the
  local allocation draft, the URL owns catalog filter/sort/page state.
  The draft never lives in the query cache.
- Money is integer cents end to end (`priceCentsPerTonne`, `budgetCents`,
  `totalCostCents`). Formatting to EUR happens only in presentation code.
  Scores and shares are numbers 0–100 / 0–1; no floats stored in the DB.
- Styling: Tailwind v4 utilities + design tokens only. No component CSS
  files, no inline style objects except computed geometry (bar widths).
- No chart libraries: distribution bars are Tailwind-styled divs sized by
  computed percentages.
- Postgres via Drizzle; schema and migrations are committed artifacts.
  Local dev uses the repo's docker-compose Postgres; never depend on a
  cloud database for tests or local dev.
- Color is never the only signal: every quality band and check status also
  carries a number or text.

## Definition of done for any task

Tests pass, typecheck passes, lint passes, `npm run build` succeeds, the
relevant PLAN.md checkbox can honestly be ticked, and — if the change is
user-visible — it works in the running dev server against the local
docker-compose database, verified before moving on.
