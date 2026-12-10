# Data licensing and cost register

Every external data provider and paid service, its terms, what it costs, and
whether commercial use is cleared. Free access does not imply commercial
rights. Each research issue updates this file, and the in-app licence notes
(`data_sources.license_note`, shown on `/status`) must match it.

Last reviewed: 2026-12-09. This is a working register, not legal advice.

## Data providers in use

| Provider | Datasets used | Terms | Commercial status | Attribution | Tier and cost | Limits | Owner |
|---|---|---|---|---|---|---|---|
| [nflverse](https://github.com/nflverse/nflverse-data) | NFL teams, schedules and results, published lines, rosters, player ids, draft details | Repository licensed [CC-BY-4.0](https://github.com/nflverse/nflverse-data/blob/main/LICENSE.md). Schedules come from Lee Sharpe's [nfldata](https://github.com/nflverse/nfldata), which has no licence file. The repository does not say who owns the underlying NFL data | **Pending review.** CC-BY permits commercial use of what nflverse licenses, but rights in the underlying NFL data are not addressed | Required (CC-BY): credit nflverse where its data appears | Free, $0 | Not live; files refresh daily. GitHub release downloads | marcrisp |
| [CollegeFootballData](https://collegefootballdata.com) (CFBD) | College conferences, teams, games, rosters, polls, coaches, NFL draft picks | [Terms of Use](https://collegefootballdata.com/terms), effective 2026-08-12 | **Cleared.** "Commercial use is permitted. Your subscription tier determines your API usage quota, not whether you may use the API commercially." | Recommended, not required: "Data provided by CollegeFootballData.com" (shown in the footer) | Free, $0, 1,000 calls/month shared with CBBD | No standalone dataset, bulk download, raw feed or mirror; no customer access to raw responses; don't present data as official NCAA/conference data; no rights to logos, names or likenesses. Key must stay server-side | marcrisp |

## Paid services

Accepted in ADRs 0008 to 0010. Not purchased yet; confirm prices on the vendor pages before buying.

| Service | Purpose | Tier | Monthly cost | Notes |
|---|---|---|---|---|
| Vercel | App hosting, preview deploys, cron (ADR 0008, 0009) | Pro | about $20 | Per seat; usage above included limits is extra |
| Neon | Managed Postgres, branch per preview (ADR 0008) | Launch | about $0 to $25 at beta | Usage-based |
| Better Auth | Authentication (ADR 0010) | Open source | $0 | Runs in our app; users in our Postgres |
| Email sender | Magic-link and alert email (ADR 0010) | To be chosen (#8 / M8) | $0 to about $20 | Provider not chosen yet |

## Monthly cost

| Item | Dev | Beta | Launch |
|---|---|---|---|
| nflverse | $0 | $0 | $0 (or replaced by a licensed feed) |
| CollegeFootballData | $0 | $0 to $1 | $1 to $5 (see upgrade options) |
| Hosting (Vercel Pro + Neon) | about $20 | about $35 to $45 | to be measured in beta |
| Email sender | $0 | $0 to $20 | to be measured in beta |
| **Total** | **about $20** | **about $35 to $66** | **to be set by error tracking (#8) and the Phase 2 provider choice** |

## Known upgrade options

| Provider | Option | Price | What it adds |
|---|---|---|---|
| CFBD | Tier 1 | $1/month | 5,000 calls, live scoreboard, game weather, adjusted metrics |
| CFBD | Tier 2 | $5/month | 30,000 calls, live play-by-play |
| CFBD | Tier 3 | $10/month | 75,000 calls, GraphQL |
| CFBD | Tiers 4 to 6 | $15, $20, $30/month | 125,000, 200,000, 500,000 calls |

Source: [collegefootballdata.com/api-tiers](https://collegefootballdata.com/api-tiers), read 2026-12-09.

## Rejected sources

| Source | Why | Decision |
|---|---|---|
| ESPN undocumented endpoints | Unofficial, no published terms permitting this use; reported personal, non-commercial restriction | [ADR 0005](adr/0005-no-unofficial-espn-endpoints.md) |

## Open questions before launch

- Rights in the NFL data distributed by nflverse (schedules, rosters, lines).
  Options: legal review, or move NFL data to a licensed provider in Phase 2.
- Whether published betting lines in the nflverse schedules may be displayed
  commercially; Phase 4 will use a licensed odds feed regardless.
