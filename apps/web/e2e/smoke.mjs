// Browser smoke test against a running app. Works on any data set (real imports
// locally, recorded fixtures in CI): it checks fixed routes, then reaches team,
// player and game pages by clicking through, never by hard-coded ids.
//
//   node e2e/smoke.mjs http://localhost:3000 [screenshotDir]
//
// Env: CHROME_PATH (browser binary), SMOKE_LINK_NAME (a player linked college<->NFL,
// e.g. "Fernando Mendoza"; the link journey is skipped when unset).
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3000";
const SHOTS = process.argv[3];
const LINK_NAME = process.env.SMOKE_LINK_NAME;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// [path, h1 pattern, body pattern, expected status]
const ROUTES = [
  ["/", /This week in football/, /Week \d+|Postseason/, 200],
  ["/?league=college", /This week in football/, /College \d{4}|No games imported/, 200],
  ["/?league=nfl", /This week in football/, /NFL \d{4}|No games imported/, 200],
  ["/nfl", /^NFL$/, /AFC|NFC/, 200],
  ["/nfl/schedule", /NFL schedule/, /Kickoff|Final/, 200],
  ["/college", /College football/, /Rankings/, 200],
  ["/college?div=fcs", /College football/, /FCS/, 200],
  ["/college/standings", /FBS standings/, /Conf/, 200],
  ["/college/schedule", /FBS schedule/, /Kickoff|Final|No games/, 200],
  ["/status", /Data sources and status/, /games/, 200],
  ["/credits", /Photo, font and video credits/, /CC BY/, 200],
  ["/search?q=zz", /Players matching/, /No NFL or college players found|Latest team/, 200],
  ["/nfl/teams/XXX", /Not found/, /imported data/, 404],
  ["/nfl/players/999999", /Not found/, /imported data/, 404],
  ["/nfl/games/bad", /Not found/, /imported data/, 404],
  ["/college/teams/abc", /Not found/, /imported data/, 404],
];

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const out = [];
const slug = (p) => p.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home";

for (const vp of [{ width: 1440, height: 900, tag: "desktop" }, { width: 390, height: 844, tag: "mobile" }]) {
  const page = await browser.newPage({ viewport: vp });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // The intended 404 documents log "Failed to load resource" in the console; any other failed request is an error.
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource: .* 404/.test(m.text()) && errors.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && r.request().resourceType() !== "document" && errors.push(`${r.status()} ${r.url()}`));

  const main = () => page.locator("main:visible");
  const check = async (label, h1, body) => {
    const heading = (await main().locator("h1").first().textContent())?.trim() ?? "";
    assert.match(heading, h1, `${vp.tag} ${label}: h1 was "${heading}"`);
    const text = await main().innerText();
    assert.match(text, new RegExp(body.source, "i"), `${vp.tag} ${label}: body missing ${body}`);
    assert.doesNotMatch(text, /Data unavailable|Invalid time|undefined|NaN/, `${vp.tag} ${label}: error text`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `${vp.tag} ${label}: horizontal overflow ${overflow}px`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${vp.tag}-${slug(label)}.png` });
    out.push(`PASS ${vp.tag} ${label}`);
    return text;
  };
  let p;
  const follow = async (selector, urlPattern, waitText) => {
    await main().locator(selector).first().click();
    await page.waitForURL(urlPattern);
    await page.getByText(waitText).first().waitFor();
    return new URL(page.url()).pathname;
  };

  for (const [path, h1, body, status] of ROUTES) {
    const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
    assert.equal(res?.status(), status, `${vp.tag} ${path}: HTTP ${res?.status()}, expected ${status}`);
    await check(path, h1, body);
  }

  // Homepage: down-and-distance sections in order, six hubs, no full tables, banner card -> game page
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const sections = await main().locator("section.home-section").evaluateAll((els) => els.map((e) => e.id));
  assert.deepEqual(sections, ["this-week", "watch", "hubs", "film-room", "coming-next"], `${vp.tag} home sections: ${sections}`);
  assert.equal(await main().locator("#this-week #headlines").count(), 1, `${vp.tag} home: headlines under the games strip`);
  assert.equal(await main().locator(".hub").count(), 6, `${vp.tag} home: expected 6 hub tiles`);
  assert.equal(await main().locator("table").count(), 0, `${vp.tag} home: no full tables`);
  assert.match(await main().locator("#headlines").innerText(), /News coming soon/, `${vp.tag} home: news placeholder`);
  assert.ok(await main().locator('#film-room a[href^="https://www.youtube.com/@"]').count() >= 4, `${vp.tag} home: film room links`);
  // Breakdown videos come from live YouTube feeds: either real video links or an honest unavailable note.
  const watch = main().locator("#watch");
  assert.ok((await watch.locator('a[href^="https://www.youtube.com/watch?v="]').count()) > 0 || /could not be loaded|No new breakdown videos/.test(await watch.innerText()), `${vp.tag} home: watch section`);
  if (await main().locator("a.strip__card:not(.strip__more)").count()) {
    p = await follow("a.strip__card:not(.strip__more)", /\/(nfl|college)\/games\//, /Published lines|Head to head/i);
    out.push(`PASS ${vp.tag} home banner card -> ${p}`);
  }

  // NFL: schedule -> game -> team -> player
  await page.goto(BASE + "/nfl/schedule", { waitUntil: "networkidle" });
  p = await follow('a[href^="/nfl/games/"]', /\/nfl\/games\//, /Published lines/i);
  await check(`NFL game ${p}`, /./, /Published lines/);
  p = await follow('a.side__name[href^="/nfl/teams/"]', /\/nfl\/teams\//, /schedule and results/i);
  await check(`NFL team ${p}`, /./, /schedule and results/);
  let nflPlayer = null;
  if (await main().locator('table a[href^="/nfl/players/"]').count()) {
    nflPlayer = (await main().locator('table a[href^="/nfl/players/"]').first().textContent())?.trim();
    p = await follow('table a[href^="/nfl/players/"]', /\/nfl\/players\/\d+/, /Linked identities/i);
    await check(`NFL player ${p}`, /./, /Roster history/);
  }

  // College: schedule -> game -> team -> player
  await page.goto(BASE + "/college/schedule", { waitUntil: "networkidle" });
  p = await follow('a[href^="/college/games/"]', /\/college\/games\/\d+/, /Head to head/i);
  await check(`college game ${p}`, /./, /Head to head/);
  p = await follow('a.side__name[href^="/college/teams/"]', /\/college\/teams\/\d+/, /schedule and results/i);
  await check(`college team ${p}`, /./, /schedule and results/);
  if (await main().locator('table a[href^="/college/players/"]').count()) {
    p = await follow('table a[href^="/college/players/"]', /\/college\/players\/\d+/, /College roster history/i);
    await check(`college player ${p}`, /./, /College roster history/);
  }

  // Search finds a player seen above
  if (nflPlayer) {
    await page.goto(`${BASE}/search?q=${encodeURIComponent(nflPlayer)}`, { waitUntil: "networkidle" });
    const text = await check("search for a known player", /Players matching/, /Latest team/);
    assert.ok(text.includes(nflPlayer), `${vp.tag} search did not list ${nflPlayer}`);
  }

  // College <-> NFL link, both directions (needs data with a known link)
  if (LINK_NAME) {
    await page.goto(`${BASE}/search?q=${encodeURIComponent(LINK_NAME)}`, { waitUntil: "networkidle" });
    await follow('a[href^="/college/players/"]', /\/college\/players\//, /Now in the NFL/i);
    await follow('.notice--link a[href^="/nfl/players/"]', /\/nfl\/players\//, /College career/i);
    out.push(`PASS ${vp.tag} college to NFL link and back (${LINK_NAME})`);
  }

  assert.deepEqual(errors, [], `${vp.tag} console or network errors`);
  out.push(`PASS ${vp.tag} no console or network errors`);
  await page.close();
}
await browser.close();
console.log(out.join("\n"));
console.log(`${out.length} checks passed`);
