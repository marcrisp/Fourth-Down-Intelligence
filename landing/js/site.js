/* ============================================================================
   Fourth Down landing page: page-local behaviour.

   The scroll engine (scrollcraft.js) is untouched. Everything bespoke lives
   here: the wire (rail + peak + close), the "Why" explanations, the scoring
   switch, the odds calculator, and the honest sign-up form. Every displayed
   figure is computed from js/scenario.js through js/model.js.
   ========================================================================== */
(function () {
  'use strict';

  var S = window.FD_SCENARIO, M = window.FD_MODEL;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = matchMedia('(max-width: 860px)');
  var SVGNS = 'http://www.w3.org/2000/svg';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function svg(tag, attrs, parent) {
    var el = document.createElementNS(SVGNS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function progressOf(section) { return parseFloat(section.style.getPropertyValue('--sc-p')) || 0; }
  function stamp(source, time) {
    var p = el('p', 'fd-source');
    p.append(source + ' · ');
    var t = el('time', null, time);
    p.appendChild(t);
    return p;
  }

  var pct1 = function (n) { return M.pct(n, 1); };

  // ------------------------------------------------------------ scenario --
  var r = S.rates;
  var projBefore = M.projection(S.usage.before, r, 0.5);
  var projAfter = M.projection(S.usage.after, r, 0.5);
  var meanYds = S.usage.after.carries * r.ypc;
  var over = M.overProb(meanYds, S.market.sd, S.market.lineAfter);
  var fair = M.noVig(S.market.overOdds, S.market.underOdds);
  var own = S.ownership;

  // ================================================================ WHY ===
  // Every explanation returns the same shape so one dialog renders them all.
  var WHY = {
    depth: function () {
      return {
        title: 'Why the depth chart changed',
        lead: 'When a starter is ruled out, the next back on the published depth chart moves up. No model involved: this one is a reported fact.',
        rows: S.depth.before.map(function (b, i) { return [b.pos, b.name, S.depth.after[i].pos + ' ' + S.depth.after[i].name]; }),
        head: ['Slot', 'Before', 'After'],
        result: 'Dorian Vale: RB2 → RB1',
        sources: [S.headline.source + ', ' + S.headline.time, S.depth.source + ', ' + S.depth.time]
      };
    },
    usage: function () {
      var b = S.usage.before, a = S.usage.after;
      return {
        title: 'Why expected snaps rose',
        lead: 'Expected usage comes from Vale\'s actual role in the two prior games Hale missed, not from a guess about the coaching staff.',
        head: ['Measure', 'As RB2', 'Without Hale'],
        rows: [
          ['Snap share', M.pct(b.snapShare), M.pct(a.snapShare)],
          ['Carries per game', String(b.carries), String(a.carries)],
          ['Targets per game', String(b.targets), String(a.targets)]
        ],
        result: 'Snap share ' + M.pct(b.snapShare) + ' → ' + M.pct(a.snapShare),
        sources: [S.usage.source + ', ' + S.usage.time]
      };
    },
    projection: function () {
      return {
        title: 'Why the projection moved',
        lead: 'Efficiency is held at Vale\'s rates (' + r.ypc + ' yards per carry, ' + M.pct(r.catchRate) + ' catch rate). Only opportunity changes, so the whole increase comes from more carries and targets. Half-PPR scoring.',
        head: ['Component', 'Working', 'Points'],
        rows: projAfter.steps.map(function (s) { return [s.label, s.input, M.fmt(s.pts, 2)]; }),
        result: 'Projection ' + M.fmt(projBefore.total, 1) + ' → ' + M.fmt(projAfter.total, 1) + ' points (' + M.signed(projAfter.total - projBefore.total, 1) + '). Previous projection used the RB2 role: ' + S.usage.before.carries + ' carries, ' + S.usage.before.targets + ' targets.',
        sources: [S.usage.source + ', ' + S.usage.time, S.headline.source + ', ' + S.headline.time]
      };
    },
    ownership: function () {
      return {
        title: 'Why ownership is climbing',
        lead: 'This is the share of fantasy leagues where each player is rostered, as an aggregate trend. It does not show individual league transactions, and nothing here is an actual add or drop record.',
        head: ['Day', 'Vale rostered', 'Hale rostered'],
        rows: own.days.map(function (d, i) { return [d, own.vale[i] + '%', own.hale[i] + '%']; }),
        result: 'Vale ' + own.vale[0] + '% → ' + own.vale[own.vale.length - 1] + '% across the week',
        sources: [own.source + ', ' + own.time]
      };
    },
    market: function () {
      return {
        title: 'Why the model and the market disagree',
        lead: 'After the report the book moved the line from ' + S.market.lineBefore + ' to ' + S.market.lineAfter + ' yards. The model estimates its own chance of the over, then compares it to the price with the book\'s margin removed.',
        head: ['Step', 'Working', 'Result'],
        rows: [
          ['Expected rushing yards', S.usage.after.carries + ' carries × ' + r.ypc, M.fmt(meanYds, 1)],
          ['Spread of outcomes', 'Standard deviation', S.market.sd + ' yds'],
          ['Model chance of over', 'Normal model, line ' + S.market.lineAfter + ' (z ' + M.fmt(over.z, 2) + ')', pct1(over.p)],
          ['Price implied', 'Over ' + M.odds(S.market.overOdds), pct1(M.implied(S.market.overOdds))],
          ['Market without margin', 'Over ' + M.odds(S.market.overOdds) + ' / Under ' + M.odds(S.market.underOdds), pct1(fair.a)]
        ],
        result: 'Model ' + pct1(over.p) + ' against market ' + pct1(fair.a) + ' (' + M.signed((over.p - fair.a) * 100, 1) + ' points). A research signal, not a recommendation, and never a guarantee.',
        sources: [S.market.source + ', ' + S.market.time, S.usage.source + ', ' + S.usage.time]
      };
    },
    career: function () {
      return {
        title: 'One record, college to pro',
        lead: 'The profile keeps a single identity for the player across the draft, so college and pro seasons sit on one line instead of two disconnected pages.',
        head: ['Season', 'Team', 'Rushing yards'],
        rows: S.career.seasons.map(function (s) { return [s.label + (s.level === 'college' ? ' (college)' : ' (pro)'), s.team, s.yds.toLocaleString('en-US')]; }),
        result: 'Drafted ' + S.career.draft + ' by Ridgeline',
        sources: [S.career.source]
      };
    },
    calc: function () { return calcWhy(); }
  };

  var dialog = $('#why');
  var lastTrigger = null;
  function openWhy(key, trigger) {
    var w = WHY[key] && WHY[key]();
    if (!w || !dialog) return;
    $('.fd-explain__title', dialog).textContent = w.title;
    $('.fd-explain__lead', dialog).textContent = w.lead;
    var table = $('.fd-explain__table', dialog);
    table.innerHTML = '';
    if (w.head) {
      var thead = table.createTHead().insertRow();
      w.head.forEach(function (h, i) { var th = el('th', null, h); th.scope = 'col'; if (i === w.head.length - 1) th.style.textAlign = 'right'; thead.appendChild(th); });
      thead.parentNode.style.cssText = 'font-size:0.75rem;color:var(--fd-ink-soft)';
    }
    var tb = table.createTBody();
    w.rows.forEach(function (row) {
      var tr = tb.insertRow();
      var th = el('th', null, row[0]); th.scope = 'row'; tr.appendChild(th);
      for (var i = 1; i < row.length; i++) tr.appendChild(el('td', null, row[i]));
    });
    $('.fd-explain__result', dialog).textContent = w.result;
    var ul = $('.fd-explain__sources', dialog);
    ul.innerHTML = '';
    w.sources.forEach(function (s) { ul.appendChild(el('li', null, s)); });
    lastTrigger = trigger;
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  }
  if (dialog) {
    dialog.addEventListener('close', function () { if (lastTrigger) lastTrigger.focus({ preventScroll: true }); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-why]');
    if (b) { e.preventDefault(); openWhy(b.getAttribute('data-why'), b); }
  });

  // =========================================================== THE PEAK ===
  var insight = $('#insight');
  var stage = insight && $('.insight', insight);
  var wires = insight && $('.insight__wires', insight);
  var report = insight && $('.report', insight);
  var nodes = insight ? $$('.node', insight) : [];

  function fillPeak() {
    $('.report__text', report).textContent = S.headline.text;
    var src = $('.report__source', report);
    src.replaceWith(stamp(S.headline.source, S.headline.time));
    var V = {
      depth: ['RB2', 'RB1', S.depth.source, S.depth.time],
      usage: [M.pct(S.usage.before.snapShare), M.pct(S.usage.after.snapShare), S.usage.source, S.usage.time],
      projection: [M.fmt(projBefore.total, 1), M.fmt(projAfter.total, 1) + '<small>pts ' + M.signed(projAfter.total - projBefore.total, 1) + '</small>', 'Fourth Down model (illustrative)', S.usage.time],
      ownership: [own.vale[0] + '%', own.vale[own.vale.length - 1] + '%<small>by Sun</small>', own.source, own.time],
      market: [String(S.market.lineBefore), S.market.lineAfter + '<small>model ' + M.pct(over.p) + ' vs ' + M.pct(fair.a) + '</small>', S.market.source, S.market.time]
    };
    nodes.forEach(function (n) {
      var v = V[n.getAttribute('data-node')];
      $('.node__before', n).textContent = v[0];
      $('.node__after', n).innerHTML = v[1];
      $('.node__source', n).replaceWith(stamp(v[2], v[3]));
      $('.fd-why', n).setAttribute('aria-label', 'Why: ' + $('.node__label', n).textContent);
    });
  }

  var wireSet = null;
  function offsetIn(node, root) {
    var x = 0, y = 0, n = node;
    while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y, w: node.offsetWidth, h: node.offsetHeight };
  }
  function layoutWires() {
    if (!stage || !wires) return;
    var W = stage.clientWidth, H = stage.clientHeight;
    wires.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    wires.innerHTML = '';
    var rb = offsetIn(report, stage);
    var paths = [];
    var phone = small.matches;
    var railX, d;
    if (!phone) {
      railX = parseFloat(getComputedStyle(document.documentElement).fontSize) * 4.75 / 2;
      var ry = rb.y + rb.h * 0.32;
      d = 'M' + railX + ' 0 V' + (ry - 40) + ' Q' + railX + ' ' + ry + ' ' + (railX + 40) + ' ' + ry + ' H' + rb.x;
      paths.push({ d: d, from: 0, to: 0.09, end: [rb.x, ry] });
      nodes.forEach(function (n) {
        var nb = offsetIn(n, stage);
        var at = parseFloat(n.getAttribute('data-at'));
        var sx = rb.x + rb.w, sy = rb.y + rb.h * 0.5;
        var ex = nb.x, ey = nb.y + nb.h * 0.5;
        var mx = sx + (ex - sx) * 0.5;
        paths.push({ d: 'M' + sx + ' ' + sy + ' C' + mx + ' ' + sy + ' ' + mx + ' ' + ey + ' ' + ex + ' ' + ey, from: at - 0.07, to: at + 0.01, end: [ex, ey], start: [sx, sy] });
      });
    } else {
      var spine = 12;
      var strip = $('.rail').offsetHeight;
      var ry2 = rb.y + 22;
      paths.push({ d: 'M' + spine + ' ' + strip + ' V' + ry2 + ' H' + rb.x, from: 0, to: 0.09, end: [rb.x, ry2] });
      nodes.forEach(function (n) {
        var nb = offsetIn(n, stage);
        var at = parseFloat(n.getAttribute('data-at'));
        var ey = nb.y + nb.h * 0.5;
        paths.push({ d: 'M' + spine + ' ' + ry2 + ' V' + ey + ' H' + nb.x, from: at - 0.07, to: at + 0.01, end: [nb.x, ey] });
      });
    }
    wireSet = paths.map(function (p) {
      var path = svg('path', { d: p.d, pathLength: '1', 'stroke-dasharray': '1 1', 'stroke-dashoffset': '1' }, wires);
      var knot = svg('circle', { cx: p.end[0], cy: p.end[1], r: '4', opacity: '0' }, wires);
      return { path: path, knot: knot, from: p.from, to: p.to, last: -1 };
    });
  }

  function updatePeak() {
    if (!insight) return;
    var p = progressOf(insight);
    if (wireSet) {
      for (var i = 0; i < wireSet.length; i++) {
        var w = wireSet[i];
        var t = clamp01((p - w.from) / (w.to - w.from));
        if (reduce) t = t > 0 ? 1 : 0;
        if (Math.abs(t - w.last) > 0.001) {
          w.path.setAttribute('stroke-dashoffset', (1 - t).toFixed(4));
          w.knot.setAttribute('opacity', t >= 0.98 ? '1' : '0');
          w.last = t;
        }
      }
    }
    for (var k = 0; k < nodes.length; k++) {
      var moved = p >= parseFloat(nodes[k].getAttribute('data-at')) + 0.02;
      if (moved !== nodes[k].classList.contains('is-moved')) nodes[k].classList.toggle('is-moved', moved);
    }
  }

  // ============================================================== RAIL ====
  var rail = $('.rail');
  var chapters = $$('[data-chapter]');
  var knots = [];
  var railFill = $('.rail__fill');
  var folioNum = $('.rail__num'), folioTitle = $('.rail__title');
  var current = -1, maxScroll = 1, tops = [];

  function buildRail() {
    var ol = $('.rail__knots');
    chapters.forEach(function (c) {
      var li = el('li');
      var a = el('a');
      a.href = '#' + c.id;
      var tip = el('span', 'rail__tip', c.getAttribute('data-chapter') + '  ' + c.getAttribute('data-title'));
      a.appendChild(tip);
      a.setAttribute('aria-label', 'Chapter ' + c.getAttribute('data-chapter') + ': ' + c.getAttribute('data-title'));
      li.appendChild(a);
      ol.appendChild(li);
      knots.push(a);
    });
  }
  function measureRail() {
    maxScroll = Math.max(document.documentElement.scrollHeight - innerHeight, 1);
    tops = chapters.map(function (c) { return c.getBoundingClientRect().top + scrollY; });
    knots.forEach(function (a, i) { a.parentNode.style.setProperty('--at', (Math.min(tops[i] / maxScroll, 1) * 100).toFixed(2) + '%'); });
  }
  function updateRail() {
    var y = scrollY, vh = innerHeight;
    var prog = clamp01(y / maxScroll);
    rail.style.setProperty('--rail-p', prog.toFixed(4));
    var cur = 0;
    for (var i = 0; i < tops.length; i++) if (tops[i] <= y + vh * 0.4) cur = i;
    if (y >= maxScroll - 2) cur = tops.length - 1;
    for (var k = 0; k < knots.length; k++) knots[k].classList.toggle('is-tied', k <= cur);
    if (cur !== current) {
      current = cur;
      folioNum.textContent = chapters[cur].getAttribute('data-chapter');
      folioTitle.textContent = chapters[cur].getAttribute('data-title');
      knots.forEach(function (a, k2) { if (k2 === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    // which ground is under the rail: middle of the margin on desktop, the
    // strip on a phone
    var probe = small.matches ? rail.offsetHeight + 1 : vh * 0.5;
    var ground = 'dark';
    for (var g = 0; g < chapters.length; g++) {
      var rc = chapters[g].getBoundingClientRect();
      if (rc.top <= probe && rc.bottom > probe) { ground = chapters[g].getAttribute('data-ground'); break; }
    }
    if (document.documentElement.getAttribute('data-rail-ground') !== ground) document.documentElement.setAttribute('data-rail-ground', ground);
  }

  // ====================================================== CAREER CHART ===
  var careerSec = $('#players');
  var careerLine = null, careerDots = [];
  function buildCareer() {
    var chart = $('.career__chart');
    if (!chart) return;
    var seasons = S.career.seasons;
    var X0 = 30, X1 = 610, Y0 = 290, Y1 = 50, max = 1300;
    var gap = 46; // the draft: a visible break between college and pro
    var step = (X1 - X0 - gap) / (seasons.length - 1);
    var pts = seasons.map(function (s, i) {
      var x = X0 + i * step + (s.level === 'pro' ? gap : 0);
      return { x: x, y: Y0 - (s.yds / max) * (Y0 - Y1), s: s };
    });
    var defs = svg('defs', {}, chart);
    var grad = svg('linearGradient', { id: 'careerFill', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
    svg('stop', { offset: '0', 'stop-color': '#f2c230', 'stop-opacity': '0.18' }, grad);
    svg('stop', { offset: '1', 'stop-color': '#f2c230', 'stop-opacity': '0' }, grad);
    [0, 500, 1000].forEach(function (v) {
      var y = Y0 - (v / max) * (Y0 - Y1);
      svg('line', { class: 'axis', x1: X0 - 10, x2: X1 + 10, y1: y, y2: y }, chart);
    });
    var dx = (pts[2].x + pts[3].x) / 2;
    svg('line', { class: 'divide', x1: dx, x2: dx, y1: 20, y2: Y0 + 10 }, chart);
    var e1 = svg('text', { class: 'era', x: X0 - 10, y: 22 }, chart); e1.textContent = 'College · Harbor State';
    var e2 = svg('text', { class: 'era', x: dx + 12, y: 22 }, chart); e2.textContent = 'Pro · Ridgeline';
    var dt = svg('text', { class: 'era', x: dx, y: Y0 + 30, 'text-anchor': 'middle' }, chart); dt.textContent = 'Draft';
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ');
    careerLine = svg('path', { class: 'line', d: d, pathLength: '1', 'stroke-dasharray': '1 1', 'stroke-dashoffset': '1' }, chart);
    pts.forEach(function (p, i) {
      var g = svg('g', { opacity: '0' }, chart);
      svg('circle', { class: 'dot', cx: p.x, cy: p.y, r: 5 }, g);
      var v = svg('text', { class: 'val', x: p.x, y: p.y - 14, 'text-anchor': 'middle' }, g); v.textContent = p.s.yds.toLocaleString('en-US');
      var l = svg('text', { x: p.x, y: Y0 + 30, 'text-anchor': 'middle' }, g); l.textContent = p.s.label;
      careerDots.push({ g: g, at: i / (pts.length - 1) });
    });
  }
  function updateCareer() {
    if (!careerLine) return;
    var t = reduce ? 1 : clamp01((progressOf(careerSec) - 0.2) / 0.28);
    careerLine.setAttribute('stroke-dashoffset', (1 - t).toFixed(4));
    careerDots.forEach(function (d) { d.g.setAttribute('opacity', t >= d.at - 0.001 ? '1' : '0'); });
  }

  // ========================================================= STRANDS =====
  var closeSec = $('#access');
  var strands = [];
  var strandKnot = null;
  function buildStrands() {
    var box = $('.strands');
    if (!box) return;
    var labels = ['News', 'Players', 'Fantasy', 'Betting', 'Insights'];
    labels.forEach(function (lab, i) {
      var y = 30 + i * 50;
      var p = svg('path', { d: 'M0 ' + y + ' C 250 ' + y + ', 330 130, 520 130', pathLength: '1', 'stroke-dasharray': '1 1', 'stroke-dashoffset': '1' }, box);
      var t = svg('text', { x: 0, y: y - 10 }, box); t.textContent = lab;
      strands.push(p);
    });
    strandKnot = svg('circle', { class: 'knot', cx: 524, cy: 130, r: 10, opacity: '0' }, box);
  }
  function updateStrands() {
    if (!strands.length) return;
    var t = reduce ? 1 : clamp01((progressOf(closeSec) - 0.12) / 0.3);
    strands.forEach(function (p) { p.setAttribute('stroke-dashoffset', (1 - t).toFixed(4)); });
    strandKnot.setAttribute('opacity', t >= 0.98 ? '1' : '0');
  }

  // ========================================================= FANTASY =====
  var scoringInputs = $$('input[name="scoring"]');
  var customWrap = $('.fantasy__custom');
  var customInput = $('#ppr-custom');
  var compareGrid = $('.compare__grid');
  var summary = null;
  function currentPpr() {
    var v = (scoringInputs.filter(function (i) { return i.checked; })[0] || {}).value;
    if (v === 'custom') {
      var n = parseFloat(customInput.value);
      return isFinite(n) && n >= 0 && n <= 2 ? n : NaN;
    }
    return parseFloat(v);
  }
  function formatName(ppr) {
    for (var k in M.SCORING) if (M.SCORING[k].ppr === ppr) return M.SCORING[k].label;
    return 'Custom (' + ppr + ' per reception)';
  }
  function renderFantasy() {
    if (!compareGrid) return;
    var isCustom = scoringInputs.some(function (i) { return i.checked && i.value === 'custom'; });
    customWrap.hidden = !isCustom;
    var ppr = currentPpr();
    customInput.setAttribute('aria-invalid', isCustom && !isFinite(ppr) ? 'true' : 'false');
    if (!isFinite(ppr)) { summary.textContent = 'Enter a reception value between 0 and 2.'; return; }
    var results = S.week.map(function (pl) { return { pl: pl, fp: M.fantasyPoints(pl, ppr) }; });
    var lead = results[0].fp.total === results[1].fp.total ? -1 : (results[0].fp.total > results[1].fp.total ? 0 : 1);
    compareGrid.innerHTML = '';
    results.forEach(function (res, i) {
      var card = el('div', 'pcard' + (i === lead ? ' is-lead' : ''));
      card.appendChild(el('p', 'pcard__rank', lead === -1 ? 'Tied' : i === lead ? 'Ranks first' : 'Ranks second'));
      card.appendChild(el('p', 'pcard__name', res.pl.name));
      card.appendChild(el('p', 'pcard__meta', res.pl.pos + ', ' + res.pl.team));
      var tot = el('p', 'pcard__total', M.fmt(res.fp.total, 1));
      tot.appendChild(el('small', null, 'pts'));
      card.appendChild(tot);
      var tbl = el('table');
      var cap = el('caption', 'fd-vh', res.pl.name + ' scoring breakdown, ' + formatName(ppr));
      tbl.appendChild(cap);
      var tb = tbl.createTBody();
      res.fp.steps.forEach(function (s) {
        if (s.label === 'Fumbles lost' && !res.pl.fumblesLost) return;
        var tr = tb.insertRow();
        if (s.label === 'Receptions') tr.className = 'is-changed';
        var th = el('th', null, s.label); th.scope = 'row'; tr.appendChild(th);
        tr.appendChild(el('td', 'input', s.input));
        tr.appendChild(el('td', null, M.fmt(s.pts, 1)));
      });
      card.appendChild(tbl);
      compareGrid.appendChild(card);
    });
    var a = results[0], b = results[1];
    summary.textContent = formatName(ppr) + ': ' + (lead === -1 ? 'tied at ' + M.fmt(a.fp.total, 1) :
      results[lead].pl.name + ' leads, ' + M.fmt(results[lead].fp.total, 1) + ' to ' + M.fmt(results[1 - lead].fp.total, 1)) + '.';
  }
  function setupFantasy() {
    if (!compareGrid) return;
    compareGrid.removeAttribute('aria-live');
    summary = el('p', 'fd-note compare__sum');
    summary.setAttribute('role', 'status');
    summary.style.marginTop = '1.25rem';
    compareGrid.parentNode.appendChild(summary);
    scoringInputs.forEach(function (i) { i.addEventListener('change', renderFantasy); });
    customInput.addEventListener('input', renderFantasy);
    renderFantasy();
  }

  // ========================================================== MOVERS =====
  function buildMovers() {
    var list = $('.movers__list');
    if (!list) return;
    [['Dorian Vale', 'RB, Ridgeline', own.vale], ['Marcus Hale', 'RB, Ridgeline', own.hale]].forEach(function (m) {
      var vals = m[2], first = vals[0], last = vals[vals.length - 1];
      var up = last >= first;
      var li = el('li', 'mover ' + (up ? 'mover--up' : 'mover--down'));
      var name = el('p', 'mover__name', m[0]);
      name.appendChild(el('small', null, m[1]));
      li.appendChild(name);
      var box = svg('svg', { viewBox: '0 0 140 36', preserveAspectRatio: 'none', role: 'img', 'aria-label': m[0] + ' rostered share by day: ' + vals.join('%, ') + '%' });
      var lo = 0, hi = 100;
      var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + (i * 140 / (vals.length - 1)).toFixed(1) + ' ' + (34 - (v - lo) / (hi - lo) * 32).toFixed(1); }).join(' ');
      svg('path', { d: d, 'vector-effect': 'non-scaling-stroke' }, box);
      li.appendChild(box);
      var delta = el('p', 'mover__delta', last + '%');
      delta.appendChild(el('small', null, (up ? '+' : '−') + Math.abs(last - first) + ' since ' + own.days[0]));
      li.appendChild(delta);
      list.appendChild(li);
    });
  }

  // ====================================================== CALCULATOR =====
  var calc = $('.calc');
  function parseOdds(s) {
    var t = String(s).trim().replace(/[−–]/g, '-').replace(/^\+/, '');
    if (!/^-?\d{3,5}$/.test(t)) return NaN;
    var n = parseInt(t, 10);
    return Math.abs(n) >= 100 ? n : NaN;
  }
  function readCalc() {
    return {
      o: parseOdds($('#odds-over').value),
      u: parseOdds($('#odds-under').value),
      p: parseFloat($('#model-p').value) / 100
    };
  }
  function renderCalc() {
    if (!calc) return;
    var v = readCalc();
    var err = [];
    $('#odds-over').setAttribute('aria-invalid', isFinite(v.o) ? 'false' : 'true');
    $('#odds-under').setAttribute('aria-invalid', isFinite(v.u) ? 'false' : 'true');
    $('#model-p').setAttribute('aria-invalid', v.p >= 0.01 && v.p <= 0.99 ? 'false' : 'true');
    if (!isFinite(v.o) || !isFinite(v.u)) err.push('American odds are 100 or more, with a sign: for example −115 or +150.');
    if (!(v.p >= 0.01 && v.p <= 0.99)) err.push('Model chance must be between 1 and 99 percent.');
    $('#odds-err').textContent = err.join(' ');
    function out(k, t) { $('[data-out="' + k + '"]', calc).textContent = t; }
    if (err.length) { ['impOver', 'margin', 'fair', 'edge', 'ev'].forEach(function (k) { out(k, 'n/a'); }); return; }
    var nv = M.noVig(v.o, v.u);
    out('impOver', pct1(M.implied(v.o)));
    out('margin', pct1(nv.overround));
    out('fair', pct1(nv.a));
    out('edge', M.signed((v.p - nv.a) * 100, 1) + ' pts');
    out('ev', M.signed(M.ev100(v.p, v.o), 2));
  }
  function calcWhy() {
    var v = readCalc();
    if (!isFinite(v.o) || !isFinite(v.u) || !(v.p >= 0.01 && v.p <= 0.99)) {
      return { title: 'Show the working', lead: 'Fix the highlighted inputs first.', rows: [], result: '', sources: [] };
    }
    var io = M.implied(v.o), iu = M.implied(v.u), nv = M.noVig(v.o, v.u);
    var profit = M.profitPer100(v.o);
    return {
      title: 'The working',
      lead: 'Each step uses only the three inputs above. Nothing is fetched from a sportsbook.',
      head: ['Step', 'Working', 'Result'],
      rows: [
        ['Implied, over', v.o < 0 ? Math.abs(v.o) + ' ÷ (' + Math.abs(v.o) + ' + 100)' : '100 ÷ (' + v.o + ' + 100)', pct1(io)],
        ['Implied, under', v.u < 0 ? Math.abs(v.u) + ' ÷ (' + Math.abs(v.u) + ' + 100)' : '100 ÷ (' + v.u + ' + 100)', pct1(iu)],
        ['Book margin', pct1(io) + ' + ' + pct1(iu) + ' − 100%', pct1(nv.overround)],
        ['Market without margin', pct1(io) + ' ÷ ' + pct1(io + iu), pct1(nv.a)],
        ['Model minus market', pct1(v.p) + ' − ' + pct1(nv.a), M.signed((v.p - nv.a) * 100, 1) + ' pts'],
        ['Expected value per 100', pct1(v.p) + ' × ' + M.fmt(profit, 2) + ' − ' + pct1(1 - v.p) + ' × 100', M.signed(M.ev100(v.p, v.o), 2)]
      ],
      result: 'Expected value is only as good as the model\'s probability. It is an estimate, never a guarantee.',
      sources: ['Inputs entered on this page (illustrative)']
    };
  }
  if (calc) {
    calc.addEventListener('input', renderCalc);
    calc.addEventListener('submit', function (e) { e.preventDefault(); });
    renderCalc();
  }

  // ========================================================== SIGN-UP ====
  // No backend exists yet. The form says so plainly and never fakes success.
  var signup = $('.signup');
  if (signup) {
    $('button[type=submit]', signup).disabled = false;
    signup.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('#signup-email', signup), status = $('.signup__status', signup);
      if (!input.value.trim() || !input.checkValidity()) {
        status.classList.add('is-error');
        input.setAttribute('aria-invalid', 'true');
        status.textContent = 'Enter a valid email address.';
        input.focus();
        return;
      }
      input.setAttribute('aria-invalid', 'false');
      status.classList.remove('is-error');
      status.textContent = 'Sign-ups aren\'t connected yet, so this email was not sent or stored anywhere. Check back soon.';
    });
  }

  // ============================================================ BOOT =====
  $$('.noise__rail > *').forEach(function (n, i) { n.style.setProperty('--i', String(i)); });

  if (report) fillPeak();
  buildRail();
  buildCareer();
  buildStrands();
  buildMovers();
  setupFantasy();

  if (window.ScrollCraft) window.ScrollCraft.mount(document.body);

  function relayout() { measureRail(); layoutWires(); updateAll(); }
  function updateAll() { updateRail(); updatePeak(); updateCareer(); updateStrands(); }

  var raf = 0;
  function tick() { raf = 0; updateAll(); }
  function schedule() { if (!raf) raf = requestAnimationFrame(tick); }
  addEventListener('scroll', schedule, { passive: true });
  // the engine writes --sc-p on its own frame; read one frame later too
  addEventListener('scroll', function () { requestAnimationFrame(schedule); }, { passive: true });
  addEventListener('resize', function () { requestAnimationFrame(relayout); });
  small.addEventListener('change', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  addEventListener('load', relayout);
  relayout();
})();
