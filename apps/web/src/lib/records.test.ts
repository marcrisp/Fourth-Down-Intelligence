import { describe, expect, it } from "vitest";
import { computeRecords, formatRecord, winPct } from "./records";

const g = (home: number, away: number, hs: number | null, as: number | null, extra: Partial<{ status: string; gameType: string; divisionGame: boolean }> = {}) => ({
  homeTeamId: home, awayTeamId: away, homeScore: hs, awayScore: as, status: hs === null ? "scheduled" : "final", gameType: "REG", ...extra,
});

describe("computeRecords", () => {
  const recs = computeRecords([
    g(1, 2, 24, 17, { divisionGame: true }),
    g(2, 1, 20, 20),
    g(3, 1, 10, 31),
    g(1, 3, null, null), // not played: ignored
    g(1, 2, 3, 30, { gameType: "WC" }), // playoffs: ignored
  ]);
  it("counts wins, losses and ties", () => {
    expect(formatRecord(recs.get(1))).toBe("2-0-1");
    expect(formatRecord(recs.get(2))).toBe("0-1-1");
    expect(formatRecord(recs.get(3))).toBe("0-1");
  });
  it("splits home, away and division", () => {
    const r = recs.get(1)!;
    expect(r.home).toEqual([1, 0, 0]);
    expect(r.away).toEqual([1, 0, 1]);
    expect(r.division).toEqual([1, 0, 0]);
    expect([r.pointsFor, r.pointsAgainst]).toEqual([75, 47]);
  });
  it("never invents a record for a team with no finals", () => {
    expect(recs.get(99)).toBeUndefined();
    expect(formatRecord(undefined)).toBe("0-0");
  });
});

it("winPct counts a tie as half a win", () => {
  expect(winPct({ wins: 2, losses: 0, ties: 1 })).toBeCloseTo(2.5 / 3);
  expect(winPct({ wins: 0, losses: 0, ties: 0 })).toBe(0);
});

it("counts postseason games when asked (college convention)", () => {
  const recs = computeRecords([g(1, 2, 24, 17), g(1, 2, 3, 30, { gameType: "POST" })], { types: ["REG", "POST"] });
  expect(formatRecord(recs.get(1))).toBe("1-1");
});
