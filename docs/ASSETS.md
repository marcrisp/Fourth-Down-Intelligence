# Assets: placeholders and how to replace them

Every image on the page today is a code-drawn SVG placeholder. Each one is a
slot: drop in a photograph with the same framing and file role, update the
`src`, and nothing else in the layout changes.

## Hero layer contract (`assets/hero/`, 1200×1500 portrait, cropped with object-fit)

| Slot | File now | Replace with | Parallax rate | Rule |
|---|---|---|---|---|
| Far | far.svg | Clean night-sky plate with two light towers, no stands | 1.6 (slowest) | Nothing that also appears in another layer |
| Mid | mid.svg | Alpha cutout of empty upper and lower stands, no team marks, no readable signage | 1.05 | Transparent above the roofline |
| Field | field.svg | Alpha cutout of turf in perspective, sideline paint, no logos | 0.6 | Transparent above the far sideline |
| Subject | subject.svg | Alpha cutout of a generic sideline down marker showing 4 | 0.1 | Base hidden by the near plane |
| Near | near.svg | Alpha cutout of out-of-focus foreground grass, solid below its edge | −0.7 (fastest) | Dips under the marker, rises at the edges |

Atmosphere slots (CSS, in `css/site.css`): `.ch--locker::before`,
`.ch--turf::before`, `.ch--booth .insight::before` can each take a
`url()` photo (locker room, turf macro, broadcast booth).

## App atmosphere slot (`--atmos`, web app)

The web app (`apps/web`) draws its night-field ground on `body::before` in
`apps/web/src/app/globals.css` ("atmosphere" block): a vertical gradient from
`--fd-night` to a slightly lifted centre and back, plus faint yard lines and a
static grain tile on `body::after`. The layer is fixed to the viewport, sits
behind all content (`z-index: -1`) and takes no pointer events.

`--atmos` is the slot for a photograph. It is set on `:root` in `globals.css` to
`/photos/atmos-night-stadium.webp` (see "App photos" below). To change it:

```css
:root { --atmos: url("/atmos/night-field.avif"); }
```

| Slot | Now | Replace with | Rule |
|---|---|---|---|
| `--atmos` | `atmos-night-stadium.webp` | Wide night-field or empty-stadium plate, dark overall, no people, no logos, no readable text | Sized `cover`, centred, fixed to the viewport |

- The photo goes underneath the gradient and yard lines, which act as a scrim
  (88% `--fd-night` at the top and bottom edges). Panels and tables keep their
  own solid or 92% backgrounds, so text never sits directly on the photo.
- Keep the file small (AVIF or WebP, under about 150 KB). It loads on every page.
- `prefers-contrast: more` replaces the whole layer with solid `--fd-night`, and
  `forced-colors: active` hides it. The photo must not carry information.
- The homepage hero (`.home-hero::before` and `::after`) adds light-tower glows
  and perspective field lines on top. It is code-drawn and has no slot yet.

## Style preamble (paste verbatim at the top of every prompt)

> Cinematic sports photography shot on 35mm anamorphic lenses at night. Stadium
> floodlights as the only key light, cool ambient fill, deep falloff into shadow.
> Colour grade of deep blue-black, warm sodium-white highlights, desaturated
> turf green. Fine film grain, slight halation on the lights, visible turf
> texture. No people, no readable text, no team, league or sponsor logos.
> Photographic realism. NOT 3D render, NOT illustration, NOT CGI, no digital glow.

## Generation (when a KIE_AI_API_KEY is set)

```bash
node <scroll-craft skill>/scripts/kie.mjs still "<preamble>\n\nEmpty stadium at night seen from field level near the sideline, two light towers upper left and far right, large empty sky across the upper half of the frame." assets/hero/raw-far.png --ar 4:5
```

Generate one plate, then extract the mid, field, subject and near planes as real
alpha cutouts and check the edges against light and dark grounds. New art gets a new
filename so phones don't keep the cached placeholder.

## App photos (`apps/web/public/photos/`)

Openly licensed photos from Wikimedia Commons, listed with their licences in
`apps/web/src/lib/media.ts` and credited at `/credits` (CC BY requires attribution).
Rules: no identifiable people, no team logos or readable signage in the visible crop.
Each is resized and re-encoded with `cwebp -metadata none` (EXIF stripped).

| File | Used for | Source | Licence |
|---|---|---|---|
| hero-night-game.webp | Homepage hero, NFL hub | A night game at Princeton Stadium, Kenneth C. Zirkel | CC BY 4.0 |
| atmos-night-stadium.webp | `--atmos`, Schedule hub | Roosevelt Stadium night 2, JonRidinger | CC BY 3.0 |
| goal-post-sunrise.webp | College hub | Goal post on Churchill High School's football field, Rick Obst | CC BY 4.0 |
| fifty-yard-line.webp | Lead headline, Standings hub | Churchill High School football field on the 50 yard line, Rick Obst | CC BY 4.0 |
| light-towers-sunset.webp | Rankings hub | Ratliff stadium, Zorin09 | CC BY 3.0 |
| night-sideline.webp | Players hub | A night game at Duane Stadium at Merrimack College, Kenneth C. Zirkel | CC BY-SA 4.0 (modified copy shared alike) |

To add one: pick a Commons file under CC0, public domain, CC BY or CC BY-SA, add it to
`PHOTOS` in `media.ts` with author, licence and source, and keep it under about 150 KB.

## Team logos (`apps/web/public/logos/nfl/`)

Official NFL team art added in #166 (sources and rights status: `assets/logos/README.md`):
`<ABBR>.svg` is each team's primary logo and `helmets/<ABBR>.webp` a 96 px helmet converted from
the pack's helmet PNG (`cwebp -q 85 -resize 96 0`). Arizona, Carolina and Cleveland have no helmet
art, so their primary logo stands in.

`apps/web/src/components/TeamMark.tsx` is the only place that maps teams to files:
`TeamHelmet` (schedule tables, homepage banner), `TeamLogo` (NFL standings, game scoreboards, team
and player page heads) and `TeamBadge` (large logo on NFL headline stories). College teams and
anything unmapped fall back to the colour dot. The trademarks belong to the NFL and its clubs; no
licence has been obtained (owner's decision, 2026-12-10). This is an exception to the "no team
logos" rule above, which still applies to photos.

## Fonts (`apps/web/src/fonts/`)

Self-hosted with `next/font/local` (`src/fonts/index.ts`). Indian Steeds is the display face for
headings and preloads; team faces have `preload: false` and download only when a page names that
team. `TeamName` (`src/components/TeamName.tsx`) sets a team's name in its own face (eight NFL clubs
have one) or in Killer College, and in its colour from `teams.color_primary`, lightened by
`readableTeamColor` until it reaches 4.5:1 on the panel ground.

Licences (FontSpace): Indian Steeds is freeware but **commercial use requires a donation**; every
other face is **freeware, non-commercial**. Before the site earns money, buy or replace them.
Not used from the collection: the "Demo" fonts (Cowboys, Friday Night Lights, Super Rich Expanded,
UT Unisportion; personal use and watermarked glyphs) and the dingbat fonts (Fly Eagles Fly,
LMS Monday Night Football). Full list with links at `/credits`.

## Palette

Neutral graphite (`landing/brand/tokens.css`): ground `#111113`, panels `#18181b` / `#222226`,
ink `#f4f4f5`, soft `#a1a1aa`, dim `#8e8e98`, chalk accent `#e4e4e7`. Colour comes from the teams.
The FDI marks and app icons still use the earlier navy/green until the new logo lands.
