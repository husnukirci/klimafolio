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
