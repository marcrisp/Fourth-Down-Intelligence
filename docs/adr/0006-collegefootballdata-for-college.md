# ADR 0006: CollegeFootballData for college football, with a quota guard

- **Status:** Accepted
- **Date:** 2026-12-09
- **Issue / PR:** #2, #102
- **Cost impact:** none today (Free tier); see DATA-SOURCES.md for upgrade costs

## Context

College teams, games, rosters, polls and draft data are needed for FBS and FCS.
CollegeFootballData's terms (effective 2026-08-12) explicitly permit commercial
use; the subscription tier sets only the quota. The Free tier allows 1,000 calls
a month, shared with college basketball.

## Decision

Use the CFBD API with a server-side key. Before each run the importer checks the
free `/info` endpoint and refuses a run that would leave fewer than 100 calls.
Finished drafts are fetched once. A daily refresh of the current season costs 8
calls (about 240 a month).

## Consequences

- Terms prohibit offering the data as a bulk dataset, raw feed or mirror, and
  representing it as official NCAA/conference data. Pages show it as part of a
  larger product, which is permitted. Attribution "Data provided by
  CollegeFootballData.com" is recommended and shown.
- Live scoreboard and weather need Tier 1 ($1/month, 5,000 calls); live
  play-by-play needs Tier 2 ($5/month).
- Revisit if refresh cadence or Phase 2 live data needs more calls.
