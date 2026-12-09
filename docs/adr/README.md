# Architecture decision records

One file per decision that is expensive to reverse: architecture, data
providers, licensing, hosting, security. Copy [`0000-template.md`](0000-template.md),
take the next number, and link the issue or PR. Superseded ADRs stay in place
with their status updated.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-nextjs-postgres-drizzle.md) | One TypeScript app on Next.js, PostgreSQL and Drizzle | Accepted |
| [0002](0002-append-only-history.md) | Current state on entity rows, history in append-only snapshot tables | Accepted |
| [0003](0003-no-fabricated-data.md) | Never show fabricated, placeholder or guessed data | Accepted |
| [0004](0004-nflverse-initial-nfl-source.md) | nflverse release files as the initial NFL source | Accepted (commercial review pending) |
| [0005](0005-no-unofficial-espn-endpoints.md) | Do not use ESPN's undocumented endpoints | Accepted |
| [0006](0006-collegefootballdata-for-college.md) | CollegeFootballData for college, with a quota guard | Accepted |
| [0007](0007-college-to-nfl-identity-links.md) | Link college and NFL records by ESPN id plus a second signal | Accepted |
| [0008](0008-hosting-and-postgres.md) | Hosting and Postgres: recommend Vercel Pro + Neon | Proposed |
| [0009](0009-job-scheduler.md) | Job scheduler: recommend cron tick + cadence table + advisory locks | Proposed |
| [0010](0010-authentication.md) | Authentication: recommend Better Auth + Drizzle | Proposed |

Open decisions: 0008 to 0010 await the owner's choice; error tracking (#8) follows hosting.

Costs and data terms live in [`../DATA-SOURCES.md`](../DATA-SOURCES.md).
