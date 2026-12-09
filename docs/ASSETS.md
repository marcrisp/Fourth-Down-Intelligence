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
