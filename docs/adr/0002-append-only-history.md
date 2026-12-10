# ADR 0002: Current state on entity rows, history in append-only snapshot tables

- **Status:** Accepted
- **Date:** 2026-12-08 (recorded 2026-12-09)
- **Issue / PR:** #3, #102
- **Cost impact:** none (storage grows slowly; see Consequences)

## Context

Spec §9: "Maintain historical snapshots of statistics, odds, projections, and
ownership changes ... Do not overwrite historical information when new data
arrives." Users must be able to see how a line or a player's status changed.

## Options considered

| Option | For | Against |
|---|---|---|
| Entity row holds current state; every change is appended to a `*_snapshots` table with the ingest run that observed it | Fast current-state reads; full history; provenance per row | Two writes per change; change detection needed to avoid duplicates |
| Append every fetch as a new row | Simplest writes | Huge duplication: most fetches change nothing |
| Temporal tables / event sourcing | Complete audit | Heavy for the team size; harder queries |

## Decision

Entity tables (`games`, `players`, `teams`) hold the current state. Changes go to
`game_snapshots`, `odds_snapshots`, `roster_snapshots`, `poll_snapshots`, each
stamped with `ingest_run_id` and `captured_at`. A snapshot is written only when
a fingerprint of the meaningful fields differs from the latest snapshot.
Upstream files whose content hash is unchanged are skipped entirely.

## Consequences

- History starts at the first import; earlier changes were never observed and
  pages say so.
- Integration tests assert that a forced re-run adds no duplicate history.
- Corrections to derived data (e.g. a wrong college-to-NFL link) remove the link
  with a logged warning; source observations are never deleted.
- Revisit if snapshot tables exceed comfortable query sizes (partition by season).
