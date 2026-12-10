# ADR 0005: Do not use ESPN's undocumented API endpoints

- **Status:** Accepted
- **Date:** 2026-12-08 (recorded 2026-12-09)
- **Issue / PR:** #3
- **Cost impact:** none

## Context

ESPN's `site.api.espn.com` endpoints are widely used for free live scores. They
are undocumented and unofficial. Third-party write-ups report that ESPN's terms
limit its content to personal, non-commercial use and that the endpoints can
change without notice. Spec §7 and §8 require permitted integrations only.

## Decision

Do not call ESPN endpoints. ESPN athlete ids are still stored when a permitted
source supplies them (nflverse, CFBD), because they are identifiers, not ESPN content.

## Consequences

Live scores need a licensed provider (Phase 2), or CFBD's paid live scoreboard
for college. Revisit only if ESPN publishes terms permitting this use.
