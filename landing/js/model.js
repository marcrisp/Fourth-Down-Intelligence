/* ============================================================================
   The arithmetic behind every illustrative number on the page.

   Pure functions, no DOM. Each one returns both a value and the steps that
   produced it, because the page's promise is that every number can show why.
   Tested by lab/model.test.mjs (run: node lab/model.test.mjs).
   ========================================================================== */
(function (root) {
  'use strict';

  var SCORING = {
    standard: { id: 'standard', label: 'Standard', ppr: 0 },
    half: { id: 'half', label: 'Half-PPR', ppr: 0.5 },
    full: { id: 'full', label: 'Full-PPR', ppr: 1 }
  };

  // Common default scoring: 0.1 per rushing or receiving yard, 6 per TD,
  // -2 per fumble lost, plus a per-reception value set by the format.
  function fantasyPoints(line, ppr) {
    var steps = [
      { label: 'Receptions', input: line.rec + ' × ' + fmt(ppr, 2), pts: line.rec * ppr },
      { label: 'Receiving yards', input: line.recYds + ' × 0.1', pts: line.recYds * 0.1 },
      { label: 'Rushing yards', input: line.rushYds + ' × 0.1', pts: line.rushYds * 0.1 },
      { label: 'Touchdowns', input: line.td + ' × 6', pts: line.td * 6 },
      { label: 'Fumbles lost', input: line.fumblesLost + ' × −2', pts: line.fumblesLost * -2 }
    ];
    var total = 0;
    for (var i = 0; i < steps.length; i++) total += steps[i].pts;
    return { total: round(total, 1), steps: steps };
  }

  // Opportunity-based projection. Efficiency held constant; usage varies.
  function projection(use, r, ppr) {
    var rushYds = use.carries * r.ypc;
    var rec = use.targets * r.catchRate;
    var recYds = rec * r.ypr;
    var tds = use.carries * r.rushTdRate + rec * r.recTdRate;
    var steps = [
      { label: 'Rushing yards', input: use.carries + ' carries × ' + r.ypc + ' yds', value: rushYds, pts: rushYds * 0.1 },
      { label: 'Receptions', input: use.targets + ' targets × ' + pct(r.catchRate) + ' catch rate', value: rec, pts: rec * ppr },
      { label: 'Receiving yards', input: fmt(rec, 2) + ' rec × ' + r.ypr + ' yds', value: recYds, pts: recYds * 0.1 },
      { label: 'Touchdowns', input: use.carries + ' × ' + r.rushTdRate + ' + ' + fmt(rec, 2) + ' × ' + r.recTdRate, value: tds, pts: tds * 6 }
    ];
    var total = 0;
    for (var i = 0; i < steps.length; i++) total += steps[i].pts;
    return { total: round(total, 1), rushYds: rushYds, steps: steps };
  }

  // American odds to implied probability (includes the sportsbook's margin).
  function implied(odds) {
    if (!isFinite(odds) || (odds > -100 && odds < 100)) return NaN;
    return odds < 0 ? -odds / (-odds + 100) : 100 / (odds + 100);
  }

  // Remove the margin from a two-sided market by normalising.
  function noVig(a, b) {
    var pa = implied(a), pb = implied(b);
    var sum = pa + pb;
    return { a: pa / sum, b: pb / sum, overround: sum - 1 };
  }

  // Profit on a winning 100-unit stake at American odds.
  function profitPer100(odds) {
    return odds < 0 ? 100 * 100 / -odds : odds;
  }

  // Expected value of a 100-unit stake given a probability of winning.
  function ev100(p, odds) {
    return p * profitPer100(odds) - (1 - p) * 100;
  }

  // Standard normal CDF (Abramowitz-Stegun 7.1.26 via erf).
  function normCdf(z) {
    var t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
    return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
  }

  // Probability a normally distributed outcome lands over a line.
  function overProb(mean, sd, line) {
    var z = (line - mean) / sd;
    return { p: 1 - normCdf(z), z: z };
  }

  function round(n, d) { var k = Math.pow(10, d); return Math.round(n * k) / k; }
  function fmt(n, d) { return Number(n).toFixed(d); }
  function pct(n, d) { return (n * 100).toFixed(d == null ? 0 : d) + '%'; }
  function signed(n, d) { var s = Number(n).toFixed(d); return (n > 0 ? '+' : n < 0 ? '−' : '') + s.replace('-', ''); }
  function odds(n) { return n > 0 ? '+' + n : '−' + Math.abs(n); }

  var api = {
    SCORING: SCORING, fantasyPoints: fantasyPoints, projection: projection,
    implied: implied, noVig: noVig, profitPer100: profitPer100, ev100: ev100,
    normCdf: normCdf, overProb: overProb,
    round: round, fmt: fmt, pct: pct, signed: signed, odds: odds
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FD_MODEL = api;
})(typeof window !== 'undefined' ? window : globalThis);
