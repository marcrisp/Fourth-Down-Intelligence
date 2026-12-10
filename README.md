# Fourth Down Intelligence

A football intelligence platform for the NFL and college football: news, player
analytics, fantasy projections and betting research, connected so every number
can explain why it moved.

**Fourth Down Intelligence is a working name.** The platform is in development.
Phase 1 (foundation) imports real NFL data from nflverse and college football
data from CollegeFootballData. Neither is a live feed yet.

## The platform app

![Homepage, desktop](docs/screenshots/app-home-fold.jpg)

The homepage shows what the platform has this week and sends people into the section pages:

- **This week (1st & 10):** a scoreboard strip of this week's NFL and college games, each linking to its game page, with the **Headlines** under it. Headlines are built only from imported data: NFL upsets against the published spread, close finishes, college poll movers and the top AP-ranked matchup. A labelled "News coming soon" card holds the place for news.
- **Watch (2nd & 7):** this week's most-watched breakdown videos from the film-room channels, read from their public YouTube feeds and refreshed hourly.
- **Explore (3rd & 3):** six hub tiles (NFL, College, Schedule, Standings, Rankings, Players), each with one real count or fact.
- **Film room (4th & 2):** links to eight YouTube film-breakdown channels, NFL and college.
- **Coming soon:** the sections not built yet, with the phase that delivers each.

A league switch (All football, NFL, College) filters the homepage. The rest of the app covers NFL and college schedules, standings, teams, rosters, players, games, polls and college-to-NFL player links.

**Look:** a neutral graphite palette with the broadcast first-down yellow as the secondary colour, football display fonts, official NFL team logos and helmets, and every team named in a headline set in its own colour (lightened only as far as needed to stay readable).

| Full homepage | Phone |
|---|---|
| <img src="docs/screenshots/app-home-desktop.jpg" alt="Full homepage on desktop" width="480"> | <img src="docs/screenshots/app-home-mobile.jpg" alt="Homepage on a phone" width="240"> |

| NFL standings | Team page | Game page |
|---|---|---|
| ![NFL standings with team logos](docs/screenshots/app-nfl-standings.jpg) | ![Kansas City Chiefs team page](docs/screenshots/app-nfl-team.jpg) | ![Vikings at Patriots game page](docs/screenshots/app-nfl-game.jpg) |

## What's here

| Path | What it is | Status |
|---|---|---|
| [`apps/web/`](apps/web) | The platform app: Next.js, PostgreSQL, Drizzle. Homepage, NFL and college schedules, standings, teams, players, games, polls and college-to-NFL links | Phase 1 built, tested |
| [`landing/`](landing) | The marketing landing page. Static HTML, CSS and JS, no build step | Built, tested |
| [`landing/brand/tokens.css`](landing/brand/tokens.css) | Brand tokens: colours, type, radius. The one place to rebrand; the app imports it | Shared by the app and the landing page |
| [`landing/css/components.css`](landing/css/components.css) | Reusable components: button, wordmark, Illustrative badge, source stamp, Why button, segmented control, field, explanation panel | Shared with the future platform |
| [`assets/logos/`](assets/logos/README.md) | NFL team logo packs, with the source and rights status of each | Reference |
| [`docs/PLATFORM-SPEC.md`](docs/PLATFORM-SPEC.md) | Full product specification for the platform | Phase 1 of 6 in progress |
| [`docs/adr/`](docs/adr/README.md) | Architecture decision records: every expensive-to-reverse decision | Reference |
| [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md) | Data licensing and cost register: terms, commercial status, costs | Reference |
| [`docs/PHASE-1.md`](docs/PHASE-1.md) | Phase 1 report: sources, limitations, schema, env vars, tests, next steps | Reference |
| [`docs/BRIEF.md`](docs/BRIEF.md) | Landing page creative brief, feeling curve and feel-check results | Reference |
| [`docs/ASSETS.md`](docs/ASSETS.md) | Every image, logo and font the app and landing page use: where it came from, its licence, and how to replace it | Reference |
| [`docs/screenshots/`](docs/screenshots) | Screenshots of the app and the landing page | Reference |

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

The Watch section reads YouTube's public feeds, so it needs an internet connection. Offline, it says the videos could not be loaded and the rest of the page still works.

Details in [`apps/web/README.md`](apps/web/README.md).

## Run the landing page

```bash
cd landing
npm start                 # serves on http://localhost:4500 (python3 http.server)
```

Any static file server works. Open the page over HTTP, not `file://`.

## Test

**Platform app** (in `apps/web`):

```bash
npm run lint && npm run typecheck   # ESLint and TypeScript
npm test                            # unit tests: records, lines, headlines, team colours, video feeds and more
npm run build
npm run test:e2e                    # with the app running: browser smoke test at desktop and phone sizes
```

The smoke test checks every main route and clicks from the homepage into a game, and from schedules into games, teams and players. It fails on horizontal overflow, console errors or failed requests. CI runs lint, typecheck, the unit tests, the build and the smoke test (against fixture data) on every pull request.

**Landing page** (in `landing`):

```bash
npm install               # playwright-core, only needed for the UI tests
npm test                  # the arithmetic behind every figure on the page
npm run test:ui           # with the server running: every control at desktop, phone and compact phone, plus no-JS
```

Both browser suites drive an installed Google Chrome. On a machine where Chrome isn't at the
macOS default path, set `CHROME_PATH`.

What the landing UI tests cover: the fantasy scoring switch (Standard, Half-PPR, Full-PPR,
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

- **The app shows only imported data.** Every figure, headline and ranking comes from
  nflverse, CollegeFootballData or a public YouTube feed. When data is missing, the page
  says so instead of filling the gap (ADR-0003). Lines are the published lines from the
  data source, not a live sportsbook feed.
- **The landing page is illustrative.** Every sample figure sits under an "Illustrative"
  label and is computed from visible inputs. Its players, teams and odds are fictional,
  and it uses no real team marks.
- The early-access form is not connected to anything. It says so and never shows a
  success message.
- Betting content is research only. Nothing is described as guaranteed, and the
  platform will never place bets.

## Rights and licences

The app's `/credits` page credits everything below; details are in [`docs/ASSETS.md`](docs/ASSETS.md).

- **NFL team logos and helmets** are trademarks of the NFL and its clubs. No licence has
  been obtained; the owner chose to use them (see [`assets/logos/README.md`](assets/logos/README.md)).
  The footer states the site is not affiliated with the NFL or any team.
- **Fonts:** most of the football display fonts are free for non-commercial use only, and
  Indian Steeds asks for a donation for commercial use. Buy or replace them before the site
  earns money.
- **Photos** are openly licensed from Wikimedia Commons (CC BY and CC BY-SA), resized and credited.
- **Videos** are links to, and thumbnails of, the creators' own YouTube uploads. The site
  does not host or re-upload any video.
- **Data:** NFL data from nflverse (CC-BY-4.0); college data from CollegeFootballData.
  Terms are in [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md).

## Known gaps

- News, live scores, fantasy, player rankings, betting analytics and watchlists are not
  built yet (Phases 2 to 4, and accounts).
- Data is imported on demand, not a live feed.
- The FDI logo marks and app icons are placeholders until the new logo is made.
- College teams have no logos yet; they show a team-colour dot.
- The landing page's hero imagery is a code-drawn placeholder (see `docs/ASSETS.md`), and
  its early-access form has no backend.
- Verified in headless Chrome at desktop, phone and compact phone sizes, and with
  reduced motion. Not yet verified on a physical phone.
- CI uses GitHub Actions that target Node 20, which GitHub is retiring. They still run, with a warning.

## Third-party code

`landing/scrollcraft.js` and `landing/scrollcraft.css` come from the scroll-craft
skill in the nateherk-design Claude Code plugin (v0.3.1). They are included
unmodified. No license file shipped with that plugin, so confirm redistribution
terms with its author before this repository is used commercially.
