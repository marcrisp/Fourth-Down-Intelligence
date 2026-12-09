import { describe, expect, it } from "vitest";
import { parseEntityPath } from "./entity-path";

describe("parseEntityPath", () => {
  it("recognises entity pages and validates ids", () => {
    expect(parseEntityPath("/nfl/teams/KC")).toEqual({ kind: "nfl-team", key: "KC", valid: true });
    expect(parseEntityPath("/nfl/teams/kc/")).toEqual({ kind: "nfl-team", key: "kc", valid: true });
    expect(parseEntityPath("/nfl/games/2026_14_DEN_NYJ")?.valid).toBe(true);
    expect(parseEntityPath("/college/teams/333")).toEqual({ kind: "college-team", key: "333", valid: true });
  });
  it("flags malformed ids without a database lookup", () => {
    expect(parseEntityPath("/nfl/players/abc")?.valid).toBe(false);
    expect(parseEntityPath("/nfl/players/0")?.valid).toBe(false);
    expect(parseEntityPath("/nfl/games/bad")?.valid).toBe(false);
    expect(parseEntityPath("/college/teams/abc")?.valid).toBe(false);
  });
  it("ignores other pages", () => {
    expect(parseEntityPath("/nfl")).toBeNull();
    expect(parseEntityPath("/nfl/schedule")).toBeNull();
    expect(parseEntityPath("/college/standings")).toBeNull();
  });
});
