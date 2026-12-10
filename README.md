# Fourth Down Intelligence

A football intelligence platform for the NFL and college football: news, player
analytics, fantasy projections and betting research, connected so every number
can explain why it moved.

**Fourth Down Intelligence is a working name.** The platform is in development.
Phase 1 (foundation) imports real NFL data from nflverse and college football
data from CollegeFootballData. Neither is a live feed yet.

## The platform app

The homepage: this week's games, real headlines from results and polls, this week's
breakdown videos, section hubs and the film room. Team names in team colours, official
team logos, and the yellow first-down line as the secondary colour.

![Homepage, desktop](docs/screenshots/app-home-fold.jpg)

| Full homepage | Phone |
|---|---|
| <img src="docs/screenshots/app-home-desktop.jpg" alt="Full homepage on desktop" width="480"> | <img src="docs/screenshots/app-home-mobile.jpg" alt="Homepage on a phone" width="240"> |

| NFL standings | Team page | Game page |
|---|---|---|
| ![NFL standings with team logos](docs/screenshots/app-nfl-standings.jpg) | ![Kansas City Chiefs team page](docs/screenshots/app-nfl-team.jpg) | ![Vikings at Patriots game page](docs/screenshots/app-nfl-game.jpg) |

## The landing page

![Desktop hero](docs/screenshots/desktop-hero.jpg)

## What's here

| Path | What it is | Status |
|---|---|---|
| [`apps/web/`](apps/web) | The platform app: Next.js, PostgreSQL, Drizzle. NFL and college schedules, teams, players, games, rankings, college-to-NFL links, and the dashboard | Phase 1 built, tested |
| [`landing/`](landing) | The marketing landing page. Static HTML, CSS and JS, no build step | Built, tested |
| [`landing/brand/tokens.css`](landing/brand/tokens.css) | Brand tokens: colours, type, radius. The one place to rebrand | Shared with the future platform |
| [`landing/css/components.css`](landing/css/components.css) | Reusable components: button, wordmark, Illustrative badge, source stamp, Why button, segmented control, field, explanation panel | Shared with the future platform |
| [`docs/PLATFORM-SPEC.md`](docs/PLATFORM-SPEC.md) | Full product specification for the platform | Phase 1 of 6 in progress |
| [`docs/adr/`](docs/adr/README.md) | Architecture decision records: every expensive-to-reverse decision | Reference |
| [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md) | Data licensing and cost register: terms, commercial status, costs | Reference |
| [`docs/PHASE-1.md`](docs/PHASE-1.md) | Phase 1 report: sources, limitations, schema, env vars, tests, next steps | Reference |
| [`docs/BRIEF.md`](docs/BRIEF.md) | Landing page creative brief, feeling curve and feel-check results | Reference |
| [`docs/ASSETS.md`](docs/ASSETS.md) | Hero layer contract and how to swap the placeholder art for photography | Reference |

## Run the platform app

```bash
docker compose up -d          # Postgres on port 5433
cd apps/web
cp .env.example .env
npm install
npm run db:migrate && npm run db:migrate:test
npm run ingest:nfl            # real NFL data from nflverse, about 30 seconds
npm run ingest:college        # college data (needs CFBD_API_KEY in .env), 8 API calls per season
npm run dev                   # http://localhost:3000
```

Details in [`apps/web/README.md`](apps/web/README.md).

## Run the landing page

```bash
cd landing
npm start                 # serves on http://localhost:4500 (python3 http.server)
```

Any static file server works. Open the page over HTTP, not `file://`.

## Test

```bash
cd landing
npm install               # playwright-core, only needed for the UI tests
npm test                  # the arithmetic behind every figure on the page
npm run test:ui           # with the server running: every control at desktop, phone and compact phone, plus no-JS
```

`test:ui` drives an installed Google Chrome. On a machine where Chrome isn't at the
macOS default path, set `CHROME_PATH`.

What the UI tests cover: the fantasy scoring switch (Standard, Half-PPR, Full-PPR,
Custom and its validation), the odds calculator and its validation, all seven
"Why" explanation panels, the early-access form, chapter navigation, horizontal
overflow at 1440, 390 and 360 px wide, console errors, and the page with JavaScript
disabled.

## How the landing page is organised

Nine chapters in a chaptered-editorial structure, each on its own ground:

0. Title page with a layered night-field hero
1. The noise: news fragments travelling sideways
2. One place: the five pillars as an index
3. Player intelligence: one career line from college to the pros
4. Fantasy analytics: a working scoring switch and ownership movers
5. A deliberate pause
6. Connected insight (the peak): one injury report wired to five numbers that move, each with its source, time and a Why panel
7. Betting research: model against market, with a working calculator
8. Close: five strands tie into one knot, early-access form

| File | Role |
|---|---|
| `landing/index.html` | All content, as real semantic markup |
| `landing/js/scenario.js` | The illustrative scenario data. Every player, team, source and figure is fictional |
| `landing/js/model.js` | Pure functions for scoring, projection, implied probability, margin removal and expected value |
| `landing/js/site.js` | Page behaviour: the margin wire, the peak, Why panels, scoring switch, calculator, form |
| `landing/scrollcraft.js`, `scrollcraft.css` | Scroll engine (third-party, unmodified, see below) |
| `landing/assets/hero/` | Five code-drawn SVG placeholder planes, each a slot for a photograph |

## Honesty rules this project follows

- No invented statistics presented as real. Every sample figure on the landing page
  sits under an "Illustrative" label and is computed from visible inputs.
- No real players, teams, league or team marks, publishers' headlines, or odds.
- The early-access form is not connected to anything. It says so and never shows a
  success message.
- Betting content is research only. Nothing is described as guaranteed, and the
  platform will never place bets.

## Known gaps

- Hero imagery is a code-drawn placeholder. See `docs/ASSETS.md` to replace it.
- The early-access form has no backend.
- Verified in headless Chrome at desktop, phone and compact phone sizes, and with
  reduced motion. Not yet verified on a physical phone.
- Fonts load from Google Fonts. Offline, the page falls back to system fonts.

## Third-party code

`landing/scrollcraft.js` and `landing/scrollcraft.css` come from the scroll-craft
skill in the nateherk-design Claude Code plugin (v0.3.1). They are included
unmodified. No license file shipped with that plugin, so confirm redistribution
terms with its author before this repository is used commercially.
