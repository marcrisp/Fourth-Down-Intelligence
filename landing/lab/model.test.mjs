// Checks the arithmetic behind every illustrative figure. Run: node lab/model.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const M = require('../js/model.js');

const near = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

// Fantasy scoring: the two-player order flips between formats.
const vale = { rec: 3, recYds: 22, rushYds: 88, td: 1, fumblesLost: 0 };
const cross = { rec: 10, recYds: 112, rushYds: 0, td: 0, fumblesLost: 0 };
assert.equal(M.fantasyPoints(vale, 0).total, 17);
assert.equal(M.fantasyPoints(vale, 0.5).total, 18.5);
assert.equal(M.fantasyPoints(vale, 1).total, 20);
assert.equal(M.fantasyPoints(cross, 0).total, 11.2);
assert.equal(M.fantasyPoints(cross, 1).total, 21.2);
assert.equal(M.fantasyPoints({ ...vale, fumblesLost: 1 }, 0).total, 15);

// Implied probability and margin removal.
near(M.implied(-115), 115 / 215);
near(M.implied(150), 0.4);
assert.ok(Number.isNaN(M.implied(50)));
const nv = M.noVig(-115, -105);
near(nv.a + nv.b, 1);
near(nv.overround, 115 / 215 + 105 / 205 - 1);

// EV: a fair coin at +100 is zero EV; at -110 it loses.
near(M.ev100(0.5, 100), 0);
near(M.ev100(0.5, -110), 0.5 * (10000 / 110) - 50);

// Normal CDF sanity.
near(M.normCdf(0), 0.5, 1e-6);
near(M.normCdf(1.96), 0.975, 1e-3);

// Projection responds to opportunity only.
const r = { ypc: 4.1, catchRate: 0.78, ypr: 7.5, rushTdRate: 0.03, recTdRate: 0.04 };
const before = M.projection({ carries: 8, targets: 2.5 }, r, 0.5).total;
const after = M.projection({ carries: 16, targets: 4 }, r, 0.5).total;
assert.ok(after > before);
console.log('model ok', { before, after, over: M.overProb(16 * 4.1, 22, 62.5).p.toFixed(3) });
