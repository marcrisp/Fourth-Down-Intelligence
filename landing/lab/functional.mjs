// Exercises every interactive element on the built page. Run with the server up:
//   node lab/functional.mjs http://localhost:4500
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const URL = process.argv[2] || 'http://localhost:4500';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const results = [];
const ok = (name) => results.push('PASS ' + name);

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 360, height: 640 }]) {
  const page = await browser.newPage({ viewport: vp });
  await page.addInitScript(() => { Element.prototype.requestPointerLock = () => {}; Element.prototype.setPointerCapture = () => {}; });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL, { waitUntil: 'networkidle' });
  const tag = `${vp.width}x${vp.height}`;

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `${tag} horizontal overflow ${overflow}px`); ok(`${tag} no horizontal overflow`);

  // Fantasy switch
  await page.locator('#fantasy').scrollIntoViewIfNeeded();
  const totals = async () => page.$$eval('.pcard', cs => cs.map(c => [c.querySelector('.pcard__name').textContent, c.querySelector('.pcard__total').firstChild.textContent, c.classList.contains('is-lead')]));
  await page.check('input[name=scoring][value="0"]', { force: true });
  assert.deepEqual(await totals(), [['Dorian Vale', '17.0', true], ['Jalen Cross', '11.2', false]]);
  await page.check('input[name=scoring][value="1"]', { force: true });
  assert.deepEqual(await totals(), [['Dorian Vale', '20.0', false], ['Jalen Cross', '21.2', true]]);
  await page.check('input[name=scoring][value="custom"]', { force: true });
  await page.fill('#ppr-custom', '2');
  assert.deepEqual((await totals()).map(t => t[1]), ['23.0', '31.2']);
  await page.fill('#ppr-custom', '9');
  assert.match(await page.textContent('.compare__sum'), /between 0 and 2/);
  ok(`${tag} scoring switch recomputes (std, PPR, custom, invalid)`);

  // Calculator
  await page.locator('#research').scrollIntoViewIfNeeded();
  const out = (k) => page.textContent(`[data-out="${k}"]`);
  assert.equal(await out('impOver'), '53.5%');
  assert.equal(await out('fair'), '51.1%');
  assert.equal(await out('edge'), '+4.5 pts');
  await page.fill('#odds-over', '+150');
  assert.equal(await out('impOver'), '40.0%');
  await page.fill('#odds-over', '50');
  assert.match(await page.textContent('#odds-err'), /American odds/);
  assert.equal(await out('ev'), 'n/a');
  await page.fill('#odds-over', '-115');
  ok(`${tag} calculator computes and validates`);

  // Why dialogs, including inside the pinned peak
  for (const key of ['career', 'calc', 'depth', 'usage', 'projection', 'ownership', 'market']) {
    const btn = page.locator(`[data-why="${key}"]`);
    await btn.scrollIntoViewIfNeeded();
    if (['depth', 'usage', 'projection', 'ownership', 'market'].includes(key)) {
      // move to the end of the pinned act so every node is live
      await page.evaluate(() => { const s = document.getElementById('insight'); scrollTo(0, s.offsetTop + s.offsetHeight - innerHeight - 4); });
      await page.waitForTimeout(400);
    }
    await btn.click();
    const open = await page.evaluate(() => document.getElementById('why').open);
    assert.ok(open, `${key} dialog opens`);
    const rows = await page.$$eval('#why tbody tr', r => r.length);
    assert.ok(rows > 0, `${key} has working rows`);
    const src = await page.$$eval('#why .fd-explain__sources li', r => r.length);
    assert.ok(src > 0, `${key} cites a source`);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.getElementById('why').open), false);
  }
  ok(`${tag} all 7 Why panels open, show working + sources, close on Esc`);

  // Sign-up: never fakes success
  await page.locator('#access').scrollIntoViewIfNeeded();
  await page.fill('#signup-email', 'not-an-email');
  await page.click('.signup button[type=submit]');
  assert.match(await page.textContent('.signup__status'), /valid email/);
  await page.fill('#signup-email', 'fan@example.com');
  await page.click('.signup button[type=submit]');
  const msg = await page.textContent('.signup__status');
  assert.match(msg, /aren't connected yet/);
  assert.equal(new globalThis.URL(page.url()).search, '');
  ok(`${tag} sign-up shows honest not-connected message, no URL leak`);

  // Rail knots navigate (desktop only; hidden on phone)
  if (vp.width > 860) {
    await page.click('.rail__knots li:nth-child(5) a');
    await page.waitForTimeout(900);
    assert.equal(await page.textContent('.rail__title'), 'Fantasy analytics');
    ok(`${tag} rail knot jumps to chapter and folio updates`);
  }
  assert.deepEqual(errors, []); ok(`${tag} no console errors`);
  await page.close();
}

// No-JS: page readable, form cannot submit personal data via GET
const ctx = await browser.newContext({ javaScriptEnabled: false });
const p2 = await ctx.newPage();
await p2.goto(URL);
const h1 = await p2.textContent('h1');
assert.equal(h1.trim(), 'Football, connected.');
const method = await p2.getAttribute('.signup', 'method');
assert.equal(method, 'post');
assert.ok(await p2.$eval('.signup button', b => b.disabled), 'submit disabled without JS');
const vis = await p2.$eval('.insight__sum', e => getComputedStyle(e).opacity);
assert.equal(vis, '1');
const noscript = await p2.$eval('noscript', n => n.textContent);
assert.match(noscript, /aren't connected yet/);
ok(`no-JS: content present, form method=${method}, noscript notice present`);
await browser.close();
console.log(results.join('\n'));
