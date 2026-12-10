// Visual regression helper for refactors.
//   node e2e/screens.mjs capture <baseUrl> <dir>      full-page screenshots of key pages
//   node e2e/screens.mjs compare <dirA> <dirB>        pixel diff per page (exit 1 if any differ)
// Uses real local data, so run both captures against the same database state.
import { chromium } from "playwright-core";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";

const PAGES = [
  "/", "/?league=college", "/nfl", "/nfl/schedule?season=2025&week=1", "/nfl/teams/KC", "/nfl/games/2026_01_NE_SEA",
  "/nfl/players/6492", "/college", "/college/standings", "/college/teams/333", "/college/games/401862844",
  "/college/players/9055", "/search?q=mendoza",
];
const VIEWPORTS = [{ width: 1440, height: 900, tag: "desktop" }, { width: 390, height: 844, tag: "mobile" }];
const [mode, a, b] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const name = (vp, p) => `${vp}-${p.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home"}.png`;

if (mode === "capture") {
  mkdirSync(b, { recursive: true });
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: vp });
    for (const p of PAGES) {
      await page.goto(a + p, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${b}/${name(vp.tag, p)}`, fullPage: true });
    }
    await page.close();
  }
  console.log(`captured ${PAGES.length * VIEWPORTS.length} screenshots in ${b}`);
} else if (mode === "compare") {
  const page = await browser.newPage();
  let bad = 0;
  for (const f of readdirSync(a).filter((x) => x.endsWith(".png")).sort()) {
    const ia = readFileSync(`${a}/${f}`).toString("base64");
    let ib;
    try { ib = readFileSync(`${b}/${f}`).toString("base64"); } catch { console.log(`MISSING ${f}`); bad++; continue; }
    const r = await page.evaluate(async ([x, y]) => {
      const load = (s) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = `data:image/png;base64,${s}`; });
      const [A, B] = await Promise.all([load(x), load(y)]);
      if (A.width !== B.width || A.height !== B.height) return { size: `${A.width}x${A.height} vs ${B.width}x${B.height}`, diff: -1 };
      const c = new OffscreenCanvas(A.width, A.height), g = c.getContext("2d");
      g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, A.width, A.height).data;
      g.clearRect(0, 0, A.width, A.height); g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, A.width, A.height).data;
      let n = 0;
      for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 30) n++;
      return { size: `${A.width}x${A.height}`, diff: n, pct: (100 * n) / (A.width * A.height) };
    }, [ia, ib]);
    const same = r.diff === 0;
    if (!same) bad++;
    console.log(`${same ? "SAME   " : "DIFFERS"} ${f} ${r.size}${r.diff > 0 ? ` ${r.diff} px (${r.pct.toFixed(3)}%)` : r.diff < 0 ? " (size changed)" : ""}`);
  }
  process.exitCode = bad ? 1 : 0;
}
await browser.close();
