# ADR 0010: Authentication provider

- **Status:** Accepted (owner decision, 2026-12-09): Better Auth + Drizzle adapter
- **Date:** 2026-12-09
- **Issue / PR:** #14
- **Cost impact:** none to low (see table)

## Context

Accounts are needed for watchlists, alerts and preferences (M8). Users should
live in, or be referenced from, our Postgres; login should support email magic
links and Google/Apple; sessions must work with Next.js 16 App Router server
components; we need rate limiting and account deletion.

## Options considered

| | Better Auth + Drizzle adapter | Auth.js (NextAuth) | Clerk | Supabase Auth | WorkOS AuthKit |
|---|---|---|---|---|---|
| Where users live | Our Postgres (tables via Drizzle) | Our Postgres | Clerk (synced by webhook) | Supabase project | WorkOS |
| Magic link, Google, Apple | Yes (plugins) | Yes | Yes | Yes | Yes |
| Next.js 16 App Router | Yes (`toNextJsHandler`, server session helpers) | v5 long in beta; now maintained by the Better Auth team, who recommend Better Auth for new projects | Yes, polished UI | Yes | Yes |
| Rate limiting, account deletion | Built in | Partly; mostly yours | Built in | Built in | Built in |
| Cost at 1k / 10k / 100k monthly users | $0 / $0 / $0 (plus an email sender) | $0 | $0 / $0 / about $1,000+ (free to 50k retained users, then $0.02 each on Pro $25) | Included in Pro $25 (100k MAU), then $0.00325 each | $0 up to 1M MAU; SSO extra |
| Lock-in | None | None | High | Medium | Medium |

Email sending (magic links) needs a provider such as Resend or Postmark,
typically free at low volume and $15 to $20/month at beta scale.

## Recommendation

**Better Auth with the Drizzle adapter**, using email magic links plus Google
and Apple sign-in. Users, sessions and accounts are ordinary tables in our
database, next to watchlists, so there's no sync and no per-user fee. It has
built-in rate limiting and account deletion, and it's the project the Auth.js
maintainers now point new apps to.

**Runner-up: Clerk** if a ready-made sign-in UI and admin dashboard matter more
than owning the user table (free up to 50,000 retained users per month).

## Consequences (if accepted)

- We own session security and must keep Better Auth updated; the security
  review (#125) covers the configuration.
- Prototype sign-in on a branch before M8 (issue testing requirement).
- Revisit if enterprise SSO is ever needed (WorkOS) or if maintenance burden outweighs Clerk's cost.

## Sources

[Better Auth Drizzle adapter](https://better-auth.com/docs/adapters/drizzle) ·
[Auth.js is now part of Better Auth](https://better-auth.com/blog/authjs-joins-better-auth) ·
[Clerk pricing summary](https://isuptime.com/blog/clerk-pricing-2026) ·
[Supabase pricing summary](https://makerkit.dev/blog/saas/supabase-pricing) ·
[WorkOS pricing summary](https://idsync.com/guides/workos-pricing)
