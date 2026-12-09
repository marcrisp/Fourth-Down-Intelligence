# UI primitives

Shared building blocks so attribution, freshness, empty states and data
tables look and behave the same on every page. All are server components.
Colours, type and radius come from the brand tokens in
[`landing/brand/tokens.css`](../../../../../landing/brand/tokens.css) (single
source; rename the brand there). Live examples: `/ui` (not linked, not indexed).

Import from `@/components/ui`.

| Primitive | Use it for | Example |
|---|---|---|
| `Panel` | Any titled section. `aside` for a label, link or filter; `note` for sources and caveats; `body` to pad plain content | `<Panel id="lines" title="Published lines" aside={<SourceBadge source="nflverse" />} note="Not a live feed.">…</Panel>` |
| `DataTable` | Every table. Adds horizontal scrolling and the shared styles. `caption` is required (hidden unless `visibleCaption`) | `<DataTable caption="Week 14 games"><thead>…</thead><tbody>…</tbody></DataTable>` |
| `StatGrid` / `Stat` | Label and value facts: records, bio, splits | `<StatGrid><Stat label="Record">9-3</Stat></StatGrid>` |
| `Timestamp` | Any time shown to users. Renders `<time dateTime>` in Eastern time; `kind="kickoff"` for game times; a missing date shows "never" (or `fallback`) | `<Timestamp date={run.finishedAt} />` |
| `SourceBadge` | Attribution for a figure or table, with the time we recorded it | `<SourceBadge source="CollegeFootballData" href="https://collegefootballdata.com" at={capturedAt} />` |
| `Chip` | Short status: `ok` (final, success), `warn` (failed, stale), `accent` (link, highlight), neutral | `<Chip tone="ok">Final</Chip>` |
| `ValueKind` | Says what kind of number this is: `reported`, `published`, `model`, `projected`, `estimated`, `illustrative`. Required next to anything that isn't a directly reported fact (ADR 0003) | `<ValueKind kind="model" />` |
| `Unavailable` | Honest empty state: what's missing, why, what fixes it. Never fill the gap with sample data | `<Unavailable title="No line published.">…</Unavailable>` |
| `FreshnessBar` | Site-wide source and last-update notice (in the root layout) | already mounted |

Rules: every figure has a source and a time somewhere on the page; model
output is labelled with `ValueKind`; no primitive renders placeholder data.
