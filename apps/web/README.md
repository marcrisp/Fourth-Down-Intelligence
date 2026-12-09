# Fourth Down Intelligence: web app

The platform app: Next.js (App Router, TypeScript), PostgreSQL and Drizzle ORM.
Phase 1 (foundation) covers NFL and college (FBS and FCS) teams, players, rosters,
schedules, games, rankings and standings, college-to-NFL career links, and the dashboard.

## Run it locally

```bash
# from the repo root: start Postgres (port 5433) with a dev and a test database
docker compose up -d

cd apps/web
cp .env.example .env          # then fill in any keys you have
npm install
npm run db:migrate            # create tables in the dev database
npm run db:migrate:test       # and in the test database
npm run ingest:nfl            # import the last five seasons plus the current one (~30 s)
npm run ingest:college        # current college season + drafts (needs CFBD_API_KEY)
npm run dev                   # http://localhost:3000
```

Re-run `npm run ingest:nfl` to refresh. Files that haven't changed upstream are
skipped. `--seasons 2024-2026` limits the range, and `--force` re-imports
unchanged files (history is still deduplicated).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run ingest:nfl` | Import NFL data from nflverse into `DATABASE_URL` |
| `npm run ingest:college` | Import college data from CollegeFootballData. `--seasons 2025-2026`, `--draft-years 2021-2026`, `--force`, and `--plan` (show call cost and quota, import nothing) |
| `npm run db:generate` | Generate a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm test` | Unit tests, plus the ingestion integration test when `TEST_DATABASE_URL` is set |
| `npm run typecheck` / `lint` | Static checks |
| `node e2e/screens.mjs capture <url> <dir>` / `compare <a> <b>` | Full-page screenshots of key pages and a pixel diff between two captures, for refactors |
| `npm run test:e2e` | Browser smoke test against a running app (needs Chrome; set `CHROME_PATH` if it isn't at the macOS default) |

## Layout

| Path | Role |
|---|---|
| `src/db/schema.ts` | Normalized, league-aware schema with append-only history tables |
| `src/ingest/http.ts` | Fetch with timeout, retries, backoff and Retry-After |
| `src/ingest/runner.ts` | One dataset import: fetch, hash, skip if unchanged, validate, write in a transaction, record the run |
| `src/ingest/providers/nflverse/` | nflverse validation and normalization (pure, tested against real fixture rows) |
| `src/ingest/nfl.ts` | NFL loader: teams, rosters and identity map, draft details, games, coaches, published lines |
| `src/ingest/providers/cfbd/`, `src/ingest/college.ts` | College loader: conferences, teams, games, rosters, polls, coaches, and draft-based college-to-NFL links. Guards the monthly API quota |
| `src/data/nfl.ts` | Read queries for pages. Every query waits for a request, so pages never show a build-time copy |
| `src/lib/` | Records, kickoff time zones, line formatting, all unit tested |
| `src/components/ui/` | Shared UI primitives (Panel, DataTable, StatGrid, Timestamp, SourceBadge, Chip, ValueKind, Unavailable). Docs in its README; live examples at `/ui` |
| `src/app/` | Pages: dashboard, NFL standings, schedule, team, player, game, search, data sources, health |

See [`docs/PHASE-1.md`](../../docs/PHASE-1.md) for the data sources, limitations and next steps.
