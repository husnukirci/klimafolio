# klimafolio

Compose a carbon credit portfolio you can defend — explainable quality
scores, live aggregates, and target checks over a transparent, synthetic
dataset.

> **Disclaimer:** all projects, registries, and market data in this
> repository are synthetic and illustrative; any resemblance to real
> companies, registries, or projects is coincidental.

## Quick start

```sh
git clone <repo-url> && cd klimafolio
npm ci
docker compose up -d   # local Postgres 16
npm run dev            # http://localhost:3000
```

Copy `.env.example` to `.env` if you need to override the database URL.

## Scripts

| Script              | What it does           |
| ------------------- | ---------------------- |
| `npm run dev`       | Dev server             |
| `npm test`          | Vitest (happy-dom)     |
| `npm run lint`      | ESLint (flat config)   |
| `npm run typecheck` | `tsc --noEmit`         |
| `npm run format`    | Prettier over the tree |
| `npm run build`     | Production build       |

## More

- [PLAN.md](PLAN.md) — goals, tiers, build order
- [PHASES.md](PHASES.md) — self-contained phase specs
- [docs/decisions.md](docs/decisions.md) — architecture decision records
- [docs/ai-workflow.md](docs/ai-workflow.md) — AI pairing friction log
