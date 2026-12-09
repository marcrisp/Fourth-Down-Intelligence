# ADR 0007: Link college and NFL player records by ESPN id plus a second signal

- **Status:** Accepted
- **Date:** 2026-12-09
- **Issue / PR:** #102
- **Cost impact:** none

## Context

Spec §3C and §13 require following a player from college into the NFL and warn
specifically about "College-to-NFL player identity mapping". CFBD's draft picks
carry `collegeAthleteId`, which is the ESPN athlete id; nflverse rosters carry
the same ESPN id for NFL players. Upstream ids are occasionally wrong (two 2021
Michael Carters have swapped ESPN ids in the NFL data).

## Decision

Keep separate player records per league, joined by `player_links` with a method
and evidence. Create a link only when the ESPN id matches AND either the names
match (case, punctuation and suffixes ignored) or the last names and the exact
draft slot match (nicknames). When the two draft records disagree, make no link
and remove any earlier one, logging a warning.

## Consequences

- 1,247 links for the 2021 to 2026 drafts; conflicts are visible on the status page.
- Undrafted players are not linked yet. A future method (name, college, rookie
  year) must be labelled as lower confidence and reviewable.
