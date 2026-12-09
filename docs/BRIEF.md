# BRIEF: Fourth Down Intelligence (landing page)

Interviewed, not self-authored. Answers below are the user's words, verbatim.
Where the user wrote "Accept default", the default they accepted is quoted after it.

Scope (user's words): "Proceed with the landing page only. The full-stack platform
and its API integrations will be a separate development effort."

Framing (user's words): "I want to keep this focused on a premium, data-driven
football intelligence platform covering both NFL and college football. The landing
page should communicate that this is more than a sports news website. It's a place
where football news, player analytics, fantasy football, and betting research all
connect."

---

## The eight

1. **Vibe:** "Accept default: night-game, precise, broadcast-grade, quiet confidence.
   References: Friday Night Lights film grade, NFL Films slow-motion footage,
   Bloomberg Terminal. I want it to feel modern, professional, and analytical
   without looking overly corporate."

2. **Scroll journey:** "Accept the default, with a stronger emphasis on how
   everything connects. Start with the chaos of football: breaking news, games,
   injuries, trades, and player movement. Introduce the platform as the place that
   brings everything together. Show how news affects players, how player
   performance affects fantasy projections, how waiver-wire trends reveal
   opportunities, and how statistics and news influence betting research. Include
   both NFL and college football, with a connection between college prospects and
   their NFL careers."
   Default accepted: Saturday/Sunday chaos (scores, news, injuries everywhere),
   one place that connects it, news ties to player ties to projection, fantasy
   edge, betting research (model vs market, honest), college to NFL career follow,
   CTA.

3. **Energy curve:** "Accept default: calm opening, builds through fantasy and
   player analytics, peaks at the news-to-projection connection, and finishes with
   a calm, confident close."

4. **Feeling per stage / memorable moment:** "I want users to feel informed,
   confident, and ahead of the curve. The main moment should be an injury or
   breaking-news headline appearing, followed by a visual explanation of how it
   impacts the team's depth chart, backup players, expected playing time, fantasy
   projections, and potentially betting markets. Make it clear why each number
   changes and link it to the supporting information."

5. **Unique feature:** "Accept the seed, but expand it. The defining feature should
   be a connected player intelligence system. A news story should visibly connect
   to the affected players, their statistics, fantasy projections, ownership
   changes, and relevant betting markets. Every projection should have supporting
   data, source attribution, and a last-updated timestamp. Users should be able to
   understand not just what changed, but WHY it changed."

6. **Distance from premium-minimal:** "Editorial with some dense
   analytics-terminal elements. I want a clean, premium sports-media experience
   with detailed statistics and charts where they matter. Avoid making the entire
   page look like a complicated trading terminal."

7. **World or chapters:** "One unbroken visual world with distinct chapters as the
   user scrolls. Keep consistent typography, colors, and visual identity, but allow
   each section to have its own atmosphere."

8. **Assets:** "Nothing established yet. Use the photographic direction with
   stadium lights, football fields, locker rooms, sidelines, stadium tunnels, and
   football-related details. Do not use identifiable real players, official NFL or
   NCAA logos, or team branding. Use temporary branding until the final brand
   identity is decided."

## Business

- **Brand name:** "Use a temporary working name: Fourth Down Intelligence. Keep
  the branding easy to change later."
- **What it is / who it's for:** "A centralized football intelligence platform for
  NFL and college football fans, fantasy football players, and people researching
  sports betting markets. It combines real-time football news, player statistics,
  fantasy projections, player movement trends, game analysis, and betting
  research."
- **Must believe by the end:** "This platform connects information that is
  normally scattered across multiple websites. It uses real data, explains its
  projections, provides supporting sources, and helps users better understand what
  is happening across football."
- **CTA:** "Accept default: Get early access."
- **Art direction:** "Accept photographic default. Use cinematic football imagery,
  stadium lighting, dark backgrounds, field textures, and subtle data
  visualizations."
- **Asset generation:** "Build with available assets and placeholders for now. Do
  not require paid image or video generation before the initial landing page is
  built."

## Five pillars (user's words)

1. Football news: NFL and college football news, injuries, trades, coaching
   changes, recruiting, and organizational developments.
2. Player intelligence: Individual player profiles, statistics, performance
   trends, depth charts, and career progression from college to the NFL.
3. Fantasy analytics: Expected fantasy points, weekly projections, player
   comparisons, ownership trends, and players being picked up or dropped.
4. Betting research: Game outcomes, spreads, totals, player props, sportsbook
   comparisons, line movements, and model-versus-market analysis.
5. Connected insights: Explain how a news event impacts a player, their expected
   performance, fantasy value, and relevant betting markets.

"The most important thing is to make the landing page communicate that these
aren't five disconnected features. They're all connected through one football
intelligence platform."

## Hard constraints (user's words)

- "Keep the landing page visually impressive, but don't pretend the actual
  platform or its data integrations are already operational. Any sample statistics
  or projections must be clearly labeled as illustrative."
- From run rules: "Mobile matters as much as desktop: compose the phone layout
  separately." "Only real numbers; no invented stats."
- No identifiable real players, no NFL/NCAA/team marks.

---

## Feeling curve (authored from the answers above, pending user review)

| Ch | Feeling | What on screen causes it |
|---|---|---|
| 0 | Anticipation | Night field under the lights, planes separating as you scroll, one calm headline |
| 1 | Overload (recognition) | The week's noise: scores, injury tags, trades, portal moves, ten tabs' worth, travelling sideways |
| 2 | Relief | A wipe: the noise collapses into one ordered index |
| 3 | Curiosity | One player's thread, drawn from a college season into an NFL career |
| 4 | Control | Visitor flips Standard / Half-PPR / PPR and the illustrative stat line recomputes in front of them |
| 5 | Hush (authored silence) | Near-empty dark screen, one small line: "Wednesday, 2:14 p.m." |
| 6 | **Revelation (peak)** | A headline drops; a wire runs from it through the depth chart, the backup's snaps, the projection, ownership, and the prop market, each number stamped with source and time |
| 7 | Clarity | Model vs market side by side, implied probability computed from the odds, risks named |
| 8 | Confidence | Everything tied to one node; the masthead settles; "Get early access" as one line and one field |

## The peak

Sentence a visitor would say: "A headline about the starter's injury dropped and I
watched a line run from it through the depth chart into the backup's projection
and the betting line, with the reason and the source on every number."
Lives in chapter 6. Largest scroll span on the page.

## Tell-someone sentence

"It's the site where one injury headline visibly rewired a backup's projection and
the betting line, and every number told me why."

## Authored silence

Chapter 5 is intentionally near-empty (one line on a dark ground). It is not dead
scroll.

## Honesty rules for this page

- Every sample figure sits inside a container labelled "Illustrative scenario".
  Fictional player names ("RB1", "RB2" or invented names clearly marked), fictional
  teams. No real players, teams, publishers' headlines, or stats.
- Illustrative numbers are computed in page JS from visible input arrays, so the
  "why" shown is the actual arithmetic.
- No counters, no platform usage stats, no testimonials, no launch date.
- Early-access form has no backend yet; it must not show false success.

---

## Feel check (after build, read cold from the contact sheets)

| Ch | Intended | Felt on first pass | Change made |
|---|---|---|---|
| 0 | Anticipation | Anticipation, but the marker collided with a light bank | Recomposed the far and subject planes |
| 1 | Overload | Sparse: "scattered" rather than overload | Added 5 fragments, overlapped them, tightened gaps. On phones it still reads more scattered than overwhelming |
| 2 | Relief | Relief (hard cut to chalk, the index wipes in) | None |
| 3 | Curiosity | Curiosity | None |
| 4 | Control | Control | None |
| 5 | Hush | Hush | None |
| 6 | Revelation | Revelation: the largest visual change and the longest span | None |
| 7 | Clarity | Clarity | None |
| 8 | Confidence | Confidence: the strands tie and the page holds on the masthead | None |
