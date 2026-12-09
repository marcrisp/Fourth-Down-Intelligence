# Phase 1: Foundation (NFL)

Status report for Phase 1 of [`PLATFORM-SPEC.md`](PLATFORM-SPEC.md). College
football is deferred until a CollegeFootballData key is available
([issue #2](https://github.com/marcrisp/Fourth-Down-Intelligence/issues/2)).
The code is in [`apps/web`](../apps/web).

## Implemented

| Spec item | Status |
|---|---|
| Application architecture | Next.js 16 (App Router, TypeScript), PostgreSQL 17, Drizzle ORM, one codebase for UI, read queries and ingestion |
| Database | Normalized, league-aware schema with append-only history (below) |
| API integration layer | Shared fetch (timeout, retries, backoff, Retry-After), dataset runner (hashing, skip-if-unchanged, validation, transactional writes, run log), and a provider module per source |
| NFL schedules | Every game for the imported seasons, kickoff converted from Eastern wall-clock to UTC with daylight saving handled |
| Teams | 32 franchises with conference, division and colours. Historical codes (OAK, SD, STL, LAR) are stored as aliases of the current franchise |
| Players | Everyone on an imported roster, with bio, draft details and every provider id the source carries |
| Game pages | Score, records, venue and weather, expected or actual QBs and head coaches, published lines with change history, head to head, status change log |
| Team pages | Record with home, away and division splits, last five results, schedule with lines, head coaches by season, roster grouped by status |
| Player pages | Bio, draft, roster history (every recorded change), linked identities across providers |
| Dashboard | League filter (All, NFL, College). This week's games with records and published lines, and the latest results. College and later-phase sections say plainly that they aren't connected |
| Also | Standings by division, schedule browser by season and week, player search, data sources and status page, `/api/health` |

## Data source

| Source | Used for | Terms | Limits |
|---|---|---|---|
| [nflverse](https://github.com/nflverse/nflverse-data) release files (`teams`, `schedules/games.csv`, `rosters/roster_YYYY.csv`, `players`) | Teams, schedules, results, published lines, rosters, player ids, draft details | Code is MIT-licensed. The NFL data it distributes belongs to its respective owners and is governed by their terms. Schedules come from Lee Sharpe's nfldata. **Commercial use must be cleared before launch.** | Free, no key. Not live: scores appear after games end. Rosters refresh daily. Lines are what the dataset publishes, not a sportsbook feed |

No other source is connected. Nothing on any page is placeholder data. Where a
source has no value, the page says "not reported" or "No line published".

## API limitations found

- **nflverse** is not real-time and carries no play-by-play here, no injury
  reports, no news and no snap counts. Live scores (Phase 2) need another source.
- **ESPN's public endpoints** are undocumented and unofficial. Third parties
  report terms limiting them to personal, non-commercial use, so they were not used.
- **CollegeFootballData** needs a key. The free tier is 1,000 calls a month,
  shared with the college basketball API (issue #2).
- **Upstream identity conflicts are real.** The import found cases where one
  provider id is attached to two different people, for example two players named
  Michael Carter sharing an ESPN id. The existing link is kept and each conflict
  is listed on the data sources page instead of being silently reassigned.

## Features that will need paid subscriptions

| Need | Candidates |
|---|---|
| Live scores and in-game stats (Phase 2) | SportsDataIO, Sportradar |
| Sportsbook odds, line movement, props (Phase 4) | The Odds API (free tier is limited), SportsDataIO, Sportradar |
| Higher CFBD limits, live plays, weather | CollegeFootballData paid tiers |
| Licensed news (Phase 2) | NewsAPI or publisher feeds and APIs |
| Fantasy projections and ownership (Phase 3) | Sleeper API (free, aggregate trends), FantasyPros or SportsDataIO (paid) |

## Database schema

All tables are in `apps/web/src/db/schema.ts`. Migrations are in `apps/web/db/migrations`.

| Table | Purpose |
|---|---|
| `leagues` | NFL, NCAAF |
| `data_sources` | Each provider, its homepage and its licence note |
| `ingest_runs` | Every import: dataset, URL, content hash, rows read, rejected and written, status, error, warnings |
| `conferences` | Conferences and divisions (self-referencing parent) |
| `teams`, `team_external_ids` | Teams and every provider code for them, including historical aliases |
| `coaches`, `team_coach_seasons` | Head coaches by team and season. Mid-season changes keep both rows |
| `players`, `player_external_ids` | Players and the cross-provider identity map (GSIS, ESPN, Sleeper, PFR, Sportradar, Yahoo, RotoWire, PFF, FantasyData). This is the basis for college-to-NFL linking |
| `roster_snapshots` | A player's team, position, jersey and status, appended whenever any of them changes |
| `games`, `game_external_ids` | Current game state, plus ids for nflverse, GSIS, PFR and ESPN |
| `game_snapshots` | Every observed change to status, score or kickoff |
| `odds_snapshots` | Published lines, appended whenever they change |

Rule: entity rows hold the current state, and the `*_snapshots` tables hold every
change with the ingest run that recorded it. Nothing historical is overwritten.

Not yet in the schema (later phases): users and watchlists, player and team stats,
injuries, transactions, news articles, projections and explanations. Accounts and
authentication arrive with the watchlist.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres for the app and the importer |
| `TEST_DATABASE_URL` | For integration tests | A separate database the tests are allowed to truncate |
| `CFBD_API_KEY` | No (issue #2) | CollegeFootballData. Unset means college sections show "not connected" |

## Tests performed

- **Unit (vitest):** time-zone conversion including the night clocks fall back,
  record and win-percentage maths, line formatting and against-the-spread grading,
  fetch retry and backoff, and validation and normalization against real nflverse
  rows (including rejecting malformed rows instead of guessing).
- **Integration (vitest + Postgres):** a full import from fixtures, then
  unchanged-file skipping, a forced re-run adding no duplicate history, a score
  arriving appending a new snapshot while keeping the old state, and a malformed
  file failing the run with nothing written.
- **Real import:** 6 seasons in about 31 s (32 teams, 1,696 games, about 18,600
  roster rows, 1,648 line snapshots). The re-run skipped every unchanged file in 6 s.
- **Browser smoke test (`e2e/smoke.mjs`):** 12 routes, including three not-found
  cases, plus a player reached through a roster link, at desktop and phone widths.
  It checks the headings, real content, no error text, no horizontal overflow and
  no console errors.
- **Static checks:** ESLint, TypeScript and a Next.js production build.

## Known limitations

- **Not live.** Scores appear once the dataset updates after a game ends.
- **No standings tiebreakers.** Standings sort by win percentage, then point
  differential, and the page says so.
- **Expected starters for upcoming games** (QBs and coaches) come from the
  source's projections and are labelled as not confirmed.
- **Depth chart** shows the listed depth position, not a ranked chart.
- **History starts at the first import.** Line and status changes before then
  weren't observed, so for completed games the recorded line is the last one
  the dataset published.
- **Invalid ids show a not-found page with HTTP 200.** Pages stream, so the
  headers are sent before the lookup finishes. Search engines still see `noindex`.
- **No accounts yet,** so no watchlist.
- **Ingestion runs on demand** (`npm run ingest:nfl`). A scheduler is a next step.

## Recommended next steps

1. Get the CFBD key and build the college adapter (issue #2), including
   college-to-NFL identity matching on the existing `player_external_ids` map.
2. Schedule the importer (cron or a hosted job, every few hours in season and
   more often on game days) and alert when `/api/health` reports stale data.
3. Choose a live-scores provider for Phase 2 and confirm its commercial terms.
4. Confirm commercial terms for nflverse-derived data before launch.
5. Make CI a required status check on `main` once the first run passes.
