import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  GameRow, RosterRow, TeamRow, canonicalAbbr, normalizeGame, normalizeRosterRow, normalizeTeams, readCsv, validateRows,
} from "./normalize";

const fixture = (name: string) => readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

describe("teams", () => {
  const { ok, rejected } = validateRows(readCsv(fixture("teams.csv")), TeamRow);
  it("parses every row", () => expect(rejected).toEqual([]));
  it("keeps exactly the 32 current franchises and maps historical abbreviations as aliases", () => {
    const { teams, aliases } = normalizeTeams(ok);
    expect(teams).toHaveLength(32);
    expect(teams.map((t) => t.abbr)).not.toContain("OAK");
    expect(aliases.LAR).toBe("LA");
    expect(teams.find((t) => t.abbr === "LA")?.division).toBe("NFC West");
  });
});

describe("games", () => {
  const { ok, rejected } = validateRows(readCsv(fixture("games.csv")), GameRow);
  it("parses every row", () => expect(rejected).toEqual([]));

  it("normalizes a completed game with scores, kickoff in UTC and ids", () => {
    const g = normalizeGame(ok.find((r) => r.game_id === "2026_01_NE_SEA")!);
    expect(g.status).toBe("final");
    expect([g.awayScore, g.homeScore]).toEqual([10, 13]);
    expect(g.kickoffAt?.toISOString()).toBe("2026-09-10T00:20:00.000Z");
    expect(g.externalIds).toContainEqual({ provider: "espn", externalId: "401872656" });
    expect(g.odds?.spreadLine).toBe(3);
  });

  it("keeps an unplayed game scheduled with no invented score", () => {
    const g = normalizeGame(ok.find((r) => r.game_id === "2026_14_DEN_NYJ")!);
    expect(g.status).toBe("scheduled");
    expect(g.homeScore).toBeNull();
    expect(g.overtime).toBeNull();
  });

  it("rejects a malformed row instead of guessing", () => {
    const rows = readCsv(fixture("games.csv"));
    const bad = { ...rows[0], season: "twenty", game_type: "XYZ" };
    const { ok: good, rejected: rej } = validateRows([bad], GameRow);
    expect(good).toHaveLength(0);
    expect(rej[0].reason).toMatch(/season|game_type/);
  });
});

describe("rosters", () => {
  const { ok, rejected } = validateRows(readCsv(fixture("roster.csv")), RosterRow);
  it("parses every row", () => expect(rejected).toEqual([]));
  it("carries every provider id for identity mapping", () => {
    const e = normalizeRosterRow(ok[0]);
    expect(e.externalIds.find((x) => x.provider === "gsis")?.externalId).toBe(e.gsisId);
    expect(e.externalIds.every((x) => x.externalId.length > 0)).toBe(true);
    expect(["DEN", "NYJ"]).toContain(e.teamAbbr);
  });
});

it("canonicalAbbr maps relocated franchises", () => {
  expect(canonicalAbbr("OAK")).toBe("LV");
  expect(canonicalAbbr("KC")).toBe("KC");
});
