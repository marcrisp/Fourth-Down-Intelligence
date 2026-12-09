# ADR 0004: nflverse release files as the initial NFL data source

- **Status:** Accepted (commercial use pending review, see DATA-SOURCES.md)
- **Date:** 2026-12-08 (recorded 2026-12-09)
- **Issue / PR:** #3
- **Cost impact:** none

## Context

Phase 1 needs NFL teams, schedules, results, rosters and player identifiers.
No source was free, official and cleared for commercial use. The owner chose to
start with a free source behind a swappable adapter.

## Options considered

| Option | For | Against |
|---|---|---|
| nflverse release files (GitHub) | Free, no key, daily rosters, full schedules with results and published lines, rich cross-provider player ids | Not live; repository is CC-BY-4.0 (attribution required) but ownership of the underlying NFL data is not stated |
| ESPN undocumented endpoints | Free, live | See ADR 0005 |
| SportsDataIO / Sportradar | Licensed, documented, live | Paid; needs a subscription decision |

## Decision

Use nflverse (`teams`, `schedules/games.csv`, `rosters/roster_YYYY.csv`,
`players`) through the provider module in `apps/web/src/ingest/providers/nflverse`.
Credit nflverse wherever its data appears (CC-BY-4.0).

## Consequences

- Fine for development and beta. Commercial launch needs either a review of the
  underlying data rights or a licensed provider (tracked in DATA-SOURCES.md).
- Live scores (Phase 2) need a different source.
- The adapter contract (#6) keeps the swap contained.
