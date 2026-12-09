// Browser smoke test against a running app: every route renders real content,
// bad ids show the not-found page, no console errors, no horizontal overflow.
// Usage: node e2e/smoke.mjs http://localhost:3217 [screenshotDir]
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3000";
const SHOTS = process.argv[3];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const ROUTES = [
  ["/", /Football dashboard/, /Week \d+/],
  ["/?league=college", /Football dashboard/, /College · \d{4}/],
  ["/nfl", /^NFL$/, /AFC East/],
  ["/nfl/schedule", /NFL schedule/, /Kickoff|Final/],
  ["/nfl/teams/KC", /Kansas City Chiefs/, /Active roster/],
  ["/nfl/games/2026_01_NE_SEA", /Seahawks|Patriots/, /Published lines/],
  ["/search?q=smith", /Players matching/, /Latest team/],
  ["/college", /College football/, /Rankings/],
  ["/college?div=fcs", /College football/, /FCS/],
  ["/college/standings", /FBS standings/, /SEC/],
  ["/college/schedule", /FBS schedule/, /Kickoff|Final/],
  ["/college/teams/333", /Alabama/, /roster/],
  ["/college/teams/abc", /Not found/, /imported data/],
  ["/search?q=mendoza", /Players matching/, /College/],
  ["/status", /Data sources and status/, /games/],
  ["/nfl/teams/XXX", /Not found/, /imported data/],
  ["/nfl/players/999999", /Not found/, /imported data/],
  ["/nfl/games/bad", /Not found/, /imported data/],
];

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const out = [];
for (const vp of [{ width: 1440, height: 900, tag: "desktop" }, { width: 390, height: 844, tag: "mobile" }]) {
  const page = await browser.newPage({ viewport: vp });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // The intended 404 documents log "Failed to load resource" in the console; any other failed request is an error.
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource: .* 404/.test(m.text()) && errors.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && r.request().resourceType() !== "document" && errors.push(`${r.status()} ${r.url()}`));
  for (const [path, h1, body] of ROUTES) {
    const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
    const expected = /Not found/.test(h1.source) ? 404 : 200;
    assert.equal(res?.status(), expected, `${vp.tag} ${path}: HTTP ${res?.status()}, expected ${expected}`);
    const heading = (await page.locator("main:visible h1").first().textContent())?.trim() ?? "";
    assert.match(heading, h1, `${vp.tag} ${path}: h1 was "${heading}"`);
    const text = await page.locator("main:visible").innerText();
    assert.match(text, new RegExp(body.source, "i"), `${vp.tag} ${path}: body missing ${body}`);
    assert.doesNotMatch(text, /Data unavailable|Invalid time|undefined|NaN/, `${vp.tag} ${path}: error text`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `${vp.tag} ${path}: horizontal overflow ${overflow}px`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${vp.tag}-${path.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home"}.png`, fullPage: false });
    out.push(`PASS ${vp.tag} ${path}`);
  }
  // A player page reached through the UI
  await page.goto(BASE + "/nfl/teams/KC", { waitUntil: "networkidle" });
  await page.locator('table a[href^="/nfl/players/"]').first().click();
  await page.waitForURL(/\/nfl\/players\/\d+/);
  await page.getByText(/Linked identities/i).waitFor();
  const playerText = await page.locator("main:visible").innerText();
  assert.match(playerText, /Roster history/i);
  assert.match(playerText, /Linked identities/i);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${vp.tag}-player.png` });
  out.push(`PASS ${vp.tag} player page via roster link`);
  // College to NFL link, both directions, reached through search
  await page.goto(BASE + "/search?q=Fernando%20Mendoza", { waitUntil: "networkidle" });
  await page.locator('main:visible a[href^="/college/players/"]').first().click();
  await page.getByText(/Now in the NFL/i).waitFor();
  await page.locator('main:visible .notice--link a[href^="/nfl/players/"]').click();
  await page.getByText(/College career/i).waitFor();
  assert.match(await page.locator("main:visible").innerText(), /Indiana/);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${vp.tag}-nfl-player-linked.png` });
  out.push(`PASS ${vp.tag} college to NFL link and back`);
  // A college game reached through a team schedule
  await page.goto(BASE + "/college/teams/333", { waitUntil: "networkidle" });
  await page.locator('main:visible a[href^="/college/games/"]').first().click();
  await page.waitForURL(/\/college\/games\/\d+/);
  await page.getByText(/Head to head/i).waitFor();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${vp.tag}-college-game.png` });
  out.push(`PASS ${vp.tag} college game via team schedule`);
  assert.deepEqual(errors, [], `${vp.tag} console errors`);
  out.push(`PASS ${vp.tag} no console errors`);
  await page.close();
}
await browser.close();
console.log(out.join("\n"));
