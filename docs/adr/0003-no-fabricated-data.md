# ADR 0003: Never show fabricated, placeholder or guessed data

- **Status:** Accepted
- **Date:** 2026-12-08 (recorded 2026-12-09)
- **Issue / PR:** #1, #3
- **Cost impact:** none

## Context

Spec §2 and §13: "Never fabricate statistics, betting odds, news, injuries, or
player projections" and "Never silently fall back to fabricated data when an
API fails." The product's credibility is the product.

## Decision

- Pages show only imported data. Missing values read "not reported" or "No line
  published"; unbuilt sections say which phase delivers them.
- Invalid upstream rows are rejected and counted, never patched. A dataset with
  too many rejects fails the run with nothing written.
- Every page shows the source and last update time; stale data is flagged.
- The marketing landing page may show sample numbers only when every one is
  labelled "Illustrative" and computed from visible inputs.
- Identity links require two agreeing signals; conflicts are reported, not resolved by guessing.

## Consequences

Some pages look emptier than competitors'. That is intended. Any future model
output (projections, probabilities) must be labelled as model output with its
inputs and timestamp (spec §4, §5).
