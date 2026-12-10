import { describe, expect, it } from "vitest";
import { closeFinishes, newestRelease, pollMovers, stageLabel, topRankedMatchup, upsets } from "./headlines";

const game = (id: number, hs: number | null, as: number | null, spreadLine: number | null = null, extra: Partial<{ status: string; overtime: boolean }> = {}) => ({
  id, homeId: id * 10, awayId: id * 10 + 1, homeScore: hs, awayScore: as,
  status: hs === null ? "scheduled" : "final", overtime: false, odds: spreadLine === null ? null : { spreadLine }, ...extra,
});

describe("upsets", () => {
  it("lists only finals the published underdog won, biggest spread first", () => {
    const out = upsets([
      game(1, 20, 24, 3), // home favored by 3, lost: upset
      game(2, 10, 31, 9.5), // home favored by 9.5, lost: bigger upset
      game(3, 30, 10, 7), // favorite won
      game(4, 17, 20, -2), // away favored, away won
      game(5, null, null, 6), // not played
      game(6, 21, 20, null), // no line: cannot call an upset
    ]);
    expect(out.map((u) => [u.game.id, u.spread, u.winner])).toEqual([[2, 9.5, "away"], [1, 3, "away"]]);
  });
  it("ignores pick'em lines and ties", () => {
    expect(upsets([game(1, 20, 24, 0), game(2, 17, 17, 3)])).toEqual([]);
  });
});

describe("closeFinishes", () => {
  it("keeps finals decided by one score or less, tightest first", () => {
    const out = closeFinishes([game(1, 24, 21), game(2, 20, 19), game(3, 35, 10), game(4, 27, 19), game(5, null, null)]);
    expect(out.map((c) => [c.game.id, c.margin])).toEqual([[2, 1], [1, 3], [4, 8]]);
  });
  it("counts overtime games even past one score", () => {
    expect(closeFinishes([game(1, 40, 30, null, { overtime: true })]).map((c) => c.game.id)).toEqual([1]);
  });
});

describe("pollMovers", () => {
  const entry = (teamId: number, rank: number | null) => ({ teamId, rank });
  it("ranks risers and fallers by places moved, and marks new entries and drop-outs", () => {
    const prev = [entry(1, 1), entry(2, 2), entry(3, 10), entry(4, 25), entry(5, 12)];
    const cur = [entry(1, 1), entry(3, 4), entry(2, 9), entry(6, 22), entry(5, 11)];
    const m = pollMovers(cur, prev);
    expect(m.risers.map((r) => [r.teamId, r.from, r.to])).toEqual([[3, 10, 4], [6, null, 22], [5, 12, 11]]);
    expect(m.fallers.map((r) => [r.teamId, r.from, r.to])).toEqual([[2, 2, 9], [4, 25, null]]);
  });
  it("returns nothing without a previous release", () => {
    expect(pollMovers([entry(1, 1)], null)).toEqual({ risers: [], fallers: [] });
  });
});

describe("topRankedMatchup", () => {
  const ranks = new Map([[10, 3], [11, 8], [20, 1], [31, 2], [40, 5]]);
  it("picks the scheduled game between two ranked teams with the best combined rank", () => {
    const g = [game(1, null, null), game(2, null, null), game(3, null, null), game(4, 20, 10)];
    // game 1: 3 vs 8 (11); game 2: 1 vs unranked; game 3: unranked vs 2; game 4 is final
    expect(topRankedMatchup(g, ranks)?.game.id).toBe(1);
  });
  it("returns null when no scheduled game has two ranked teams", () => {
    expect(topRankedMatchup([game(2, null, null)], ranks)).toBeNull();
  });
});

describe("stageLabel", () => {
  it("uses week numbers only in the regular season", () => {
    expect(stageLabel("REG", 14)).toBe("Week 14");
    expect(stageLabel("WC", 19)).toBe("Wild Card");
    expect(stageLabel("POST", 1)).toBe("Postseason");
  });
});

describe("newestRelease", () => {
  const rel = (poll: string, seasonType: string, week: number, t: number) => ({ poll, seasonType, week, capturedAt: new Date(t) });
  const names = ["Playoff Committee Rankings", "AP Top 25"];
  it("prefers the latest release, and the first-named poll on a tie", () => {
    expect(newestRelease([rel("AP Top 25", "regular", 15, 9), rel("Playoff Committee Rankings", "regular", 15, 2)], names)?.poll).toBe("Playoff Committee Rankings");
    expect(newestRelease([rel("Playoff Committee Rankings", "regular", 15, 1), rel("AP Top 25", "postseason", 1, 0)], names)?.poll).toBe("AP Top 25");
  });
  it("ignores polls not named", () => {
    expect(newestRelease([rel("Coaches Poll", "regular", 16, 1)], names)).toBeNull();
  });
});
