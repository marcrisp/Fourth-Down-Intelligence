import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateRows } from "../nflverse/normalize";
import { DraftPickRow, GameRow, PollWeekRow, RosterRow, TeamRow, hometown, nameKey, normalizeCollegeGame, parseJson } from "./normalize";

const fixture = (n: string) => parseJson(readFileSync(new URL(`./__fixtures__/${n}.json`, import.meta.url), "utf8"));

describe("CFBD rows", () => {
  it.each([["teams", TeamRow], ["games", GameRow], ["roster", RosterRow], ["rankings", PollWeekRow], ["draft", DraftPickRow]] as const)(
    "%s fixture validates",
    (name, schema) => {
      const { rejected } = validateRows(fixture(name), schema as never);
      expect(rejected).toEqual([]);
    },
  );

  it("normalizes a completed game with scores and UTC kickoff", () => {
    const { ok } = validateRows(fixture("games"), GameRow);
    const g = normalizeCollegeGame(ok[0])!;
    expect(g.status).toBe("final");
    expect(g.homeScore).not.toBeNull();
    expect(g.kickoffAt?.toISOString()).toBe("2026-08-29T16:00:00.000Z");
    expect(g.gameType).toBe("REG");
  });

  it("keeps an unplayed game scheduled and maps postseason", () => {
    const { ok } = validateRows(fixture("games"), GameRow);
    expect(normalizeCollegeGame(ok[2])!.status).toBe("scheduled");
    expect(normalizeCollegeGame(ok[2])!.homeScore).toBeNull();
    expect(normalizeCollegeGame(ok[3])!.gameType).toBe("POST");
  });

  it("does not treat a completed game without scores as final", () => {
    const { ok } = validateRows([{ ...(fixture("games")[0] as object), homePoints: null }], GameRow);
    expect(normalizeCollegeGame(ok[0])!.status).toBe("scheduled");
  });

  it("skips spring and all-star games", () => {
    const { ok } = validateRows([{ ...(fixture("games")[0] as object), seasonType: "allstar" }], GameRow);
    expect(normalizeCollegeGame(ok[0])).toBeNull();
  });

  it("rejects a malformed game row instead of guessing", () => {
    const { rejected } = validateRows([{ ...(fixture("games")[0] as object), homeId: "Alabama" }], GameRow);
    expect(rejected).toHaveLength(1);
  });
});

describe("helpers", () => {
  it("formats hometowns", () => {
    const base = { homeCity: "Crestview", homeState: "FL", homeCountry: "USA" } as never;
    expect(hometown(base)).toBe("Crestview, FL");
    expect(hometown({ homeCity: null, homeState: null, homeCountry: "Australia" } as never)).toBe("Australia");
  });
  it("compares names ignoring case, punctuation and suffixes", () => {
    expect(nameKey("Marvin Harrison Jr.")).toBe(nameKey("marvin harrison"));
    expect(nameKey("Ja'Marr Chase")).toBe(nameKey("JaMarr Chase"));
    expect(nameKey("Michael Carter II")).toBe(nameKey("Michael Carter"));
    expect(nameKey("Josh Allen")).not.toBe(nameKey("Josh Allan"));
  });
});
