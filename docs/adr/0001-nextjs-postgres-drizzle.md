# ADR 0001: One TypeScript app on Next.js, PostgreSQL and Drizzle

- **Status:** Accepted
- **Date:** 2026-12-08 (recorded 2026-12-09)
- **Issue / PR:** #3
- **Cost impact:** none (open-source stack; hosting is ADR-to-come, #4)

## Context

The repository had only a static landing page. Phase 1 of the spec needs an
app with server-side data access, an ingestion layer, a normalized relational
schema with history, and responsive pages. One developer plus an assistant
maintain it, so fewer languages and moving parts matter.

## Options considered

| Option | For | Against |
|---|---|---|
| Next.js (App Router, TypeScript) + PostgreSQL + Drizzle | One language for UI, queries and ingestion; server components keep keys server-side; Postgres handles relational data, history and JSON; Drizzle gives typed SQL and plain migrations | Next.js 16 changes quickly (Cache Components, async params) |
| FastAPI (Python) + Next.js frontend | Python is stronger for statistical modelling later | Two languages, two deploys, a REST layer between them |
| Next.js + a document database | Flexible schema | Relationships (player, team, game, market) and append-only history are a poor fit |

## Decision

Next.js with TypeScript in `apps/web`, PostgreSQL 17 (Docker locally), Drizzle
ORM with generated SQL migrations. Approved by the project owner before Phase 1.

## Consequences

- Ingestion jobs, read queries and pages share types and validation (zod).
- Pages read the database at request time (`connection()`), so they never show
  a build-time copy; Cache Components require Suspense boundaries around reads.
- Revisit if the modelling work in Phases 3 to 4 needs Python libraries that
  can't run as a separate job: that would add a Python worker, not replace the app.
