# AI workflow — friction log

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
