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
  one `next build` regenerates it; noted so CI order runs build-independent
  steps against a fresh checkout deliberately.
