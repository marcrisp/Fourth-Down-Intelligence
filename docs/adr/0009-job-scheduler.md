# ADR 0009: Background job scheduler for ingestion

- **Status:** Accepted (owner decision, 2026-12-09): cron tick + cadence table + advisory locks
- **Date:** 2026-12-09
- **Issue / PR:** #5
- **Cost impact:** none for the recommendation; see options for paid alternatives

## Context

Ingestion runs by hand. Every later feature (live scores, news, odds,
ownership) needs scheduled, observable, retryable jobs that never overlap.
The jobs must reuse the existing runner and `ingest_runs` log.

### Cadence needed

| Dataset | Off-season | In season | Game days |
|---|---|---|---|
| nflverse teams | weekly | weekly | weekly |
| nflverse schedules/games | daily | every 3 h | every 30 min |
| nflverse rosters (current season) | daily | every 6 h | every 6 h |
| nflverse players (draft details) | weekly | weekly | weekly |
| CFBD current season (8 calls) | weekly | daily | daily (quota: about 240 calls/month) |
| CFBD drafts | once per year, after the draft | | |
| Live scores (Phase 2) | off | off | every 1 to 2 min |
| Odds (Phase 4) | daily | hourly | every 1 to 5 min |

## Options considered

| | Platform cron + DB-driven schedule | pg-boss / Graphile Worker | Inngest | Trigger.dev | GitHub Actions schedule |
|---|---|---|---|---|---|
| How jobs run | A cron tick (every minute) calls one route; it runs each dataset whose cadence is due | A worker process polls a Postgres queue | Hosted orchestrator calls our functions | Hosted runners execute our tasks | CI runner executes a script |
| Needs a long-running worker | No | Yes (does not fit Vercel functions) | No | No | No |
| Minute-level cadence | Yes (Vercel Pro cron) | Yes | Yes | Yes | No: 5-minute minimum, delays of 5 to 30 min or skipped runs are common |
| Overlap prevention | Postgres advisory lock per dataset | Singleton jobs (pg-boss) | Concurrency keys | Concurrency keys | Concurrency groups |
| Retries | Next tick retries; fetch-level retries already exist | Built in | Built in, durable steps | Built in | Re-run manually |
| Observability | `ingest_runs` + alerts (#9) | Queue tables + `ingest_runs` | Hosted dashboard | Hosted dashboard | Actions logs |
| Cost | $0 extra | $0 (plus a worker host) | Free 50k executions/mo; Pro $99/mo | Free $5 credit/mo; Hobby $10, Pro $50 | Free for public repos |
| New vendor | No | No | Yes | Yes | No |

## Recommendation

**Platform cron tick + a cadence table + Postgres advisory locks**, built on the
existing runner:

- One cron entry calls `/api/cron/tick` every minute, authenticated with a secret.
- The tick reads a cadence config (environment or a JSON file, per dataset and
  season phase) and starts each dataset that is due, judged by `ingest_runs`.
- Each dataset run takes `pg_try_advisory_lock(hash(source, dataset))`. A second
  trigger for the same dataset sees the lock held and records nothing, so two
  overlapping triggers produce exactly one run.
- A failed run is retried by the next tick that finds it due, with backoff
  (double the interval after each consecutive failure, capped).
- Failures surface through `ingest_runs`, `/api/health` and alerts (#9).

This adds no vendor or cost and keeps one source of truth (`ingest_runs`).
**Upgrade path:** if multi-step workflows appear (e.g. fetch odds, recompute
projections, notify users), move those to Inngest; the per-dataset runner stays.

Not GitHub Actions: no minute cadence, and scheduled runs are commonly delayed
or dropped.

## Consequences (if accepted)

- The advisory-lock overlap guard works with any scheduler, so it can ship
  before the hosting decision.
- Each tick must finish within the function limit; long backfills run as manual
  CLI jobs or are split per season.
- Revisit if job chains need durable steps, or if the tick regularly approaches
  the function time limit.

## Sources

[Vercel limits (cron)](https://vercel.com/docs/limits) ·
[pg-boss](https://github.com/timgit/pg-boss) ·
[Graphile Worker](https://worker.graphile.org/) ·
[Inngest pricing summary](https://omniyond.com/blog/inngest-pricing) ·
[Trigger.dev pricing summary](https://www.zenml.io/blog/trigger-dev-pricing) ·
[GitHub Actions schedule limitations](https://dev.to/ksivamuthu/github-actions-scheduled-workflows-understanding-the-limitations-and-possible-solutions-5hm5)
