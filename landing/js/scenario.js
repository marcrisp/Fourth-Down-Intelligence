/* ============================================================================
   Illustrative scenario data.

   EVERYTHING in this file is fictional: the players, the teams, the headline,
   the sources and every number. It exists so the landing page can demonstrate
   how the platform will connect and explain data, with every displayed figure
   computed from the inputs below rather than typed into the markup.

   No real API is called. When the platform exists, these shapes are roughly
   what its normalized responses will look like, which is the only reason they
   are structured this way.
   ========================================================================== */
(function () {
  'use strict';

  var LABEL = 'Illustrative scenario. Fictional players, teams, sources and figures.';

  var teams = {
    ridgeline: { name: 'Ridgeline Foxes', level: 'Pro (fictional)' },
    harbor: { name: 'Harbor State', level: 'College (fictional)' },
    coast: { name: 'Coastline Mariners', level: 'Pro (fictional)' }
  };

  // The breaking item the peak chapter is built around.
  var headline = {
    kind: 'Injury',
    text: 'Ridgeline running back Marcus Hale ruled out for Sunday with an ankle injury',
    source: 'Team injury report (fictional)',
    time: 'Wed 2:14 p.m. ET'
  };

  // Depth chart before and after the report.
  var depth = {
    before: [
      { pos: 'RB1', name: 'Marcus Hale' },
      { pos: 'RB2', name: 'Dorian Vale' },
      { pos: 'RB3', name: 'Theo Banks' }
    ],
    after: [
      { pos: 'RB1', name: 'Dorian Vale' },
      { pos: 'RB2', name: 'Theo Banks' },
      { pos: 'Out', name: 'Marcus Hale' }
    ],
    source: 'Team depth chart release (fictional)',
    time: 'Wed 2:31 p.m. ET'
  };

  // Usage model inputs for Dorian Vale. "before" is the role as RB2; "after"
  // is the role in the two prior games Hale missed (fictional history).
  var usage = {
    before: { snapShare: 0.36, carries: 8, targets: 2.5 },
    after: { snapShare: 0.66, carries: 16, targets: 4 },
    source: 'Play-by-play, two prior games without Hale (fictional)',
    time: 'Wed 2:40 p.m. ET'
  };

  // Efficiency inputs held constant across the change, so the only thing the
  // projection responds to is opportunity. That is the point of the example.
  var rates = {
    ypc: 4.1,        // yards per carry
    catchRate: 0.78, // receptions per target
    ypr: 7.5,        // yards per reception
    rushTdRate: 0.03,
    recTdRate: 0.04
  };

  var ownership = {
    // Aggregate share of fantasy leagues where the player is rostered, by day.
    // This is a trend across leagues, not a record of individual transactions.
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    vale: [27, 28, 41, 52, 57, 60, 61],
    hale: [96, 96, 91, 86, 84, 83, 82],
    source: 'Aggregate roster data across leagues (fictional)',
    time: 'Sun 11:00 a.m. ET'
  };

  var market = {
    prop: 'Dorian Vale rushing yards',
    lineBefore: 34.5,
    lineAfter: 62.5,
    overOdds: -115,
    underOdds: -105,
    sd: 22,          // model's spread of outcomes, in rushing yards
    source: 'Sportsbook odds feed (fictional)',
    time: 'Wed 4:05 p.m. ET'
  };

  // One illustrative week for the scoring switch. Two players whose order
  // flips depending on the scoring format.
  var week = [
    { name: 'Dorian Vale', pos: 'RB', team: 'Ridgeline', rec: 3, recYds: 22, rushYds: 88, td: 1, fumblesLost: 0 },
    { name: 'Jalen Cross', pos: 'WR', team: 'Coastline', rec: 10, recYds: 112, rushYds: 0, td: 0, fumblesLost: 0 }
  ];

  // Career line for the player chapter: college to pro, rushing yards by season.
  var career = {
    player: 'Dorian Vale',
    seasons: [
      { label: 'Fr', level: 'college', team: 'Harbor State', yds: 412 },
      { label: 'So', level: 'college', team: 'Harbor State', yds: 988 },
      { label: 'Jr', level: 'college', team: 'Harbor State', yds: 1240 },
      { label: 'Y1', level: 'pro', team: 'Ridgeline', yds: 287 },
      { label: 'Y2', level: 'pro', team: 'Ridgeline', yds: 541 }
    ],
    draft: 'Round 4 (fictional)',
    source: 'Season totals (fictional)'
  };

  window.FD_SCENARIO = {
    label: LABEL,
    teams: teams,
    headline: headline,
    depth: depth,
    usage: usage,
    rates: rates,
    ownership: ownership,
    market: market,
    week: week,
    career: career
  };
})();
