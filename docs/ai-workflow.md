# AI workflow

This repo was pair-built with an AI coding agent (Claude Code) under the
working agreement in [CLAUDE.md](../CLAUDE.md): one phase per session, strict
TDD in the domain core, small conventional commits, and an obligation to log
friction as it happened. The [raw log](#raw-friction-log) at the bottom was
appended incident by incident during the build; this narrative was written
once, at release, from that log — it contains nothing the log doesn't back.

## What the process was

Each phase ran as a fresh session that read only CLAUDE.md, PLAN.md, and its
own spec in PHASES.md, then implemented, self-reviewed against the phase
checklist, and opened a PR. The interesting part is not that the agent wrote
most of the code — it did — but which safety nets actually fired, and how
often.

## Where the AI was wrong, per phase

**P0 (scaffold).** Two near-misses before the first commit: the generated
`.gitignore` contained `.env*`, which would have silently ignored the
committed `.env.example` (caught by running `git check-ignore` on purpose),
and a typecheck failure from a Next-generated global type was deliberately
pushed to confirm CI would catch it on a fresh checkout — it did, on run #1.

**P1 (domain, strict TDD).** The red-green-refactor loop left little room
for wrong behavior, and none got through. What did appear was low-grade test
smell: a redundant ternary (`dimension === "deliveryRisk" ? 50 : 50`) found
by re-reading the diff after commit, not by any tool.

**P2 (schema, seed, API).** The generated seed re-rolled a random registry
inside a description template, so a project's prose could contradict its own
`registry` column — the kind of bug no type system flags, caught only by
re-reading generated output before running it. Tooling side effects also
showed up here: `drizzle-kit` naming a migration `0000_outstanding_nomad`
(regenerated with an explicit name), and `next dev` silently appending a
generated block to CLAUDE.md during a curl check (reverted; `agentRules:
false`).

**P3 (catalog).** The two worst UI bugs of the build. The detail page
returned HTTP 200 for unknown ids because a root `loading.tsx` flushed the
status line before `notFound()` ran — curl QA caught it, and the first
suggested fix was also wrong (Next 16 streams metadata), so the real fix was
scoping the Suspense boundary into a route group. A self-review subagent
caught that five debounced filter inputs shared one timer, so a second edit
within 300 ms visibly wiped the first field's pending change.

**P4 (builder).** The friction ran the other way: the phase spec itself was
internally inconsistent (an availability check that "fails when typing" is
unreachable once the store clamps every commit). It was resolved explicitly
— raw keystrokes visible while focused, clamp on commit, fail path kept for
loaded portfolios — and recorded as a deviation instead of silently picking
one reading.

**P5 (persistence).** Generated tests assumed vitest defaults this repo
doesn't use (`globals: true`, so testing-library never auto-cleaned up), and
passed singly while failing as a suite. The React hooks lint rules rejected
two hydration designs in a row, which forced the better one — draft
provenance (`sourceSlug`) moved into the store. A self-review subagent then
caught the build's most serious bug: a catalog detour before saving turned
an update into a silent fork of a new portfolio.

**P6 (docs).** Verifying `docs/api.md` by exercising every documented
parameter with curl caught an undocumented 500 (unknown `projectId` hitting
the FK constraint uncaught) and one doc drift (`target` documented as
omittable, actually required).

## What caught what

Roughly in descending order of value:

1. **Out-of-band verification** — curl against the running server and
   browser replays caught the 200-instead-of-404, the debounce race
   (verified), and the P6 FK 500. Nothing inside the type system would have.
2. **Self-review subagents** — caught the two highest-severity bugs of the
   build (the save fork, the debounce race). Both were state-over-time bugs
   invisible to any single-file read.
3. **Re-reading generated output** — the seed prose contradiction, the
   `.gitignore` near-miss, the redundant ternary. Cheap and repeatedly
   worth it.
4. **Lint and tests as design pressure** — the hooks rules didn't just block
   bad code, they forced a better state design; the strict-TDD domain core
   shipped zero logic bugs that any later phase uncovered.

## Closing reflection

The honest summary: the agent's failure mode was almost never syntax or
API misuse — it was plausible code resting on an assumption that wasn't
true _here_ (vitest globals, a Suspense boundary's interaction with
`notFound()`, a template's variable reuse). None of those announce
themselves. The mitigations that mattered were boring and procedural:
verify claims against the running system, re-read everything before and
after commit, and keep tests strict enough to fail when behavior drifts.

Prompt wording mattered less than expected — almost nothing in the log is
"reworded the prompt until it worked." The leverage was upstream, in
writing phase specs precise enough to implement against; the one time a
spec contradicted itself (P4), that surfaced as implementation friction,
not as a bad prompt. And the process obligations (log-as-you-go, ADRs in
the same commit, deviations in the PR) cost a few minutes per phase and are
the only reason this document could be written without reconstruction.

## Raw friction log

One line per incident, appended as it happens (never reconstructed).
Format: `date — phase — what happened — what fixed it`.

- 2026-08-11 — P0 — create-next-app refuses non-empty directories, and the
  sandbox blocked scaffolding outside the worktree — scaffolded into a
  `scaffold/` subdirectory, moved files up, deleted template leftovers
  (AGENTS.md, template README/CLAUDE.md, hero SVGs).
- 2026-08-11 — P0 — generated scaffold `.gitignore` had `.env*`, which would
  have silently ignored the committed `.env.example` — caught by
  `git check-ignore` before the first commit; narrowed to `.env` /
  `.env.*` with `!.env.example`.
- 2026-08-11 — P0 — typecheck failed on `LayoutProps` after deleting the
  scaffold's `.next/` (it is a Next-generated global type, not an import) —
  pushed anyway to watch CI catch it on a fresh checkout (it did, run #1);
  fixed by prefixing the typecheck script with `next typegen`.
- 2026-08-11 — P1 — worktree sandbox refused a heredoc append
  (`cat >> file << EOF`) as "too complex to verify" — switched to the
  editor tool for all test additions; no shell redirects into the tree.
- 2026-08-11 — P1 — first draft of the drivers per-dimension test contained
  a redundant ternary (`dimension === "deliveryRisk" ? 50 : 50`) — caught
  on post-commit re-read, cleaned up in a follow-up refactor commit.
- 2026-08-11 — P2 — this machine has no Docker, but port 5432 was already
  served by a Homebrew postgresql@17 — created the `klimafolio` role/db
  there so the repo's standard `DATABASE_URL` works unchanged; CI keeps the
  `postgres:16` service container as the reference environment.
- 2026-08-11 — P2 — generated seed's first draft re-rolled a random registry
  inside the description template, so a project's prose could contradict its
  `registry` field — caught on pre-run re-read, fixed to reuse the picked
  value.
- 2026-08-11 — P2 — seed test used `readFileSync(new URL(...))`, which
  happy-dom's `URL` global rejects ("must be of scheme file") — switched to
  a cwd-relative path and pinned DB-touching tests to
  `@vitest-environment node`.
- 2026-08-11 — P2 — `drizzle-kit generate` named the migration
  `0000_outstanding_nomad` — regenerated with `--name
projects-portfolios-items` so the committed artifact reads like a schema
  change, not a codename.
- 2026-08-11 — P2 — `next dev` silently appended a generated "agent rules"
  block to CLAUDE.md during the curl acceptance check — reverted the edit
  and set `agentRules: false` in next.config.ts so the working agreement
  stays hand-maintained.
- 2026-08-11 — P3 — generated detail page returned HTTP 200 for unknown ids:
  the root loading.tsx put a Suspense boundary above every route, so the 200
  status line was flushed before `notFound()` ran. curl QA caught it; the
  first fix attempt (throw notFound in generateMetadata) also failed because
  Next 16 streams metadata — scoping loading.tsx into a `(catalog)` route
  group was the actual fix.
- 2026-08-11 — P3 — self-review subagent caught a race in the generated
  FilterBar: five debounced inputs shared one timer, so editing a second
  field within 300ms cancelled (and visibly wiped) the first field's pending
  edit — fixed by merging pending patches into one buffer flushed as a
  single URL write, verified by replaying the two-field interaction in the
  browser.
- 2026-08-11 — P4 — the phase spec's QA line "set tonnage to exceed
  availability (availability check fails, input clamps)" is internally
  inconsistent with its own store contract: a `setTonnes` that clamps to
  `1..availableTonnes` makes the availability-fail state unreachable from
  typing. Resolved during implementation, not by silently picking one: the
  input keeps raw keystrokes visible while focused, the store clamps every
  commit (so the check stays green), and blur snaps the field to the
  clamped value; the check's fail path still guards loaded portfolios and
  is unit-tested in the domain. Deviation recorded in the PR.
- 2026-08-11 — P5 — generated build-page tests passed singly but failed as a
  suite with "found multiple elements": the vitest config has no
  `globals: true`, so testing-library's automatic cleanup never registers
  and renders accumulate across tests. The generated tests had assumed the
  default; fixed with an explicit `afterEach(cleanup)` and a comment saying
  why.
- 2026-08-11 — P5 — the first two generated designs for slug hydration were
  rejected by the React hooks lint rules at commit time: reading a ref
  during render (`react-hooks/refs`), then `setState` inside the sync
  effect (`react-hooks/set-state-in-effect`). The rules forced the better
  design — the draft's provenance (`sourceSlug`) belongs in the Zustand
  store itself, which killed the local bookkeeping state entirely and also
  gave "which portfolio is this draft from" a single owner.
- 2026-08-11 — P5 — self-review subagent caught a silent data fork: POST vs
  PUT was decided from the URL slug alone, so loading `/build?slug=A`,
  detouring through the catalog, and returning to bare `/build` turned the
  next save into a new portfolio while the user believed they were updating
  A. Fixed by backing the URL with the store's `sourceSlug` (which the
  hydration redesign had conveniently just introduced) and pinned with two
  new tests; re-verified the flow in the browser.
- 2026-08-11 — P6 — the api.md curl audit (every documented param exercised)
  caught an undocumented 500: POST/PUT with an unknown `projectId` hit the FK
  constraint uncaught. Fixed with an explicit existence check in the service
  (`UnknownProjectError` → 400 with the offending ids) and a handler test;
  also caught that `target` was documented as omittable but is required.
- 2026-08-11 — post-v1 — the first real Vercel build failed: the generated
  `db/client.ts` threw for a missing `DATABASE_URL` at import time, and
  `next build` imports every route module to collect config — a coupling no
  local check caught because dev and CI always have the env set. Fixed by
  lazy-initializing the pool (`getDb()`/`getPool()`), pinned with a test
  that imports the client with the env stubbed empty.
