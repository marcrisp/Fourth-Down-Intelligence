# ADR 0008: Hosting, deployment target and managed Postgres

- **Status:** Accepted (owner decision, 2026-12-09): Vercel Pro + Neon Launch
- **Date:** 2026-12-09
- **Issue / PR:** #4
- **Cost impact:** recurring (see the cost table; add the chosen rows to DATA-SOURCES.md)

## Context

The app runs only locally. Staging, production, scheduled ingestion (#7), error
tracking (#8) and alerting (#9) are all blocked on a host. Requirements:

- Next.js 16 with Cache Components, Partial Prefetching and Proxy (Node runtime).
- Ingestion runs of 6 s to 100 s today (nflverse about 31 s for six seasons,
  CFBD about 100 s); live polling later every 1 to 2 minutes.
- PostgreSQL 17 with extensions such as `pg_trgm`; append-only history grows steadily.
- Preview environments per pull request; secrets kept out of the repo and out of
  client bundles; commercial use allowed on the plan.
- One developer: low operational load matters more than raw cost.

## Options considered

Prices are from vendor pages and recent third-party summaries read on 2026-12-09
(links at the end); confirm on the vendor page before buying.

| | Vercel Pro + Neon | Railway | Render | Fly.io + Managed Postgres | AWS (App Runner/ECS + RDS) |
|---|---|---|---|---|---|
| Next.js 16 support | Native (Cache Components, PPR, Proxy built for it) | Container (`next start`); PPR works without CDN integration | Container; same as Railway | Container; same | Container; same, most setup |
| Long ingestion jobs | Functions up to 800 s (Pro); 30 min in beta | Long-running services and cron services | Cron jobs and background workers, per-minute billing | Machines run as long as needed | Anything |
| Scheduler options | Vercel Cron (per-minute on Pro, 100 per project) | Cron services, 5-minute minimum interval | Cron jobs | Machines with schedules, or a worker | EventBridge |
| Postgres | Neon: serverless PG, branch per PR preview, scales to zero | Railway Postgres (container, you manage backups/size) | Managed PG from about $6/mo | Managed PG: Developer $4 (pauses), Basic $38 | RDS, most capable, most expensive |
| PR previews | Built in; Neon branch per preview | PR environments | Preview environments (Pro workspace) | Manual | Manual |
| Ops load | Lowest | Low | Low | Medium | High |
| Commercial use on entry plan | Hobby is non-commercial: Pro ($20/mo) required | Yes | Yes | Yes | Yes |

### Estimated monthly cost

| Level | Vercel Pro + Neon Launch | Railway | Render | Fly.io |
|---|---|---|---|---|
| Dev / staging only | about $20 + $0 to $5 | about $5 | about $13 | about $9 |
| Beta (low traffic, daily + hourly jobs) | about $20 + $15 to $25 | about $20 to $30 | about $25 to $45 | about $45 |
| Launch (steady traffic, minute-level jobs in season) | about $20 + usage $30 to $80 + Neon $50 to $100 | about $50 to $100 | about $60 to $120 | about $80 to $150 |

## Recommendation

**Vercel Pro for the app and cron, Neon (Launch) for PostgreSQL 17**, in a US East region close to both.

- It is the platform Next.js 16's newest features (Cache Components, Partial
  Prefetching, Proxy) are built and tested on, so it carries the least risk for this app.
- A Neon branch for each PR preview gives every preview its own database copy.
- 800-second functions cover today's ingestion runs with room to spare, and
  per-minute cron covers live polling.
- It has the lowest operational load for a one-person team.

**Runner-up: Render.** It's cheaper at the low end, runs the app as a plain
container with no function limits, and still has cron and managed Postgres.
Choose it if keeping the monthly bill under about $15 matters more than native
Next.js integration.

## Consequences (if accepted)

- Pro plan required for commercial use, about $20/month from day one.
- Functions are billed on active CPU and memory; an ingestion run waiting on a
  slow API still pays for memory. Keep runs short and skip unchanged files (already done).
- Use Neon's pooled connection string for the app (serverless connection limits).
- Migration path if limits bite: the app is a standard `next build`/`next start`
  container, so it can move to Render, Railway or Fly without code changes;
  Neon is plain Postgres (`pg_dump` out).
- Revisit if function limits block a job (move that job to a worker) or the
  monthly bill passes about $150 before revenue.

## Sources

[Vercel limits](https://vercel.com/docs/limits) ·
[Vercel functions limits](https://vercel.com/docs/functions/limitations) ·
[Vercel Fluid compute changelog](https://vercel.com/changelog/higher-defaults-and-limits-for-vercel-functions-running-fluid-compute) ·
[Neon pricing summary](https://fastero.com/blog/neon-pricing) ·
[Railway pricing summary](https://outplane.com/blog/railway-pricing) ·
[Render pricing summary](https://www.beam.cloud/blog/render-pricing) ·
[Fly.io pricing](https://fly.io/docs/about/pricing/) ·
[Fly.io Managed Postgres](https://fly.io/mpg/)
