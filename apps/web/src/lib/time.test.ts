import { describe, expect, it } from "vitest";
import { easternToInstant } from "./time";

describe("easternToInstant", () => {
  it("handles daylight time (EDT, UTC-4)", () => {
    expect(easternToInstant("2026-09-09", "20:20")?.toISOString()).toBe("2026-09-10T00:20:00.000Z");
  });
  it("handles standard time (EST, UTC-5)", () => {
    expect(easternToInstant("2026-12-13", "13:00")?.toISOString()).toBe("2026-12-13T18:00:00.000Z");
  });
  it("handles the night clocks fall back", () => {
    expect(easternToInstant("2026-11-01", "20:20")?.toISOString()).toBe("2026-11-02T01:20:00.000Z");
  });
  it("returns null for missing or malformed input instead of guessing", () => {
    expect(easternToInstant("2026-12-13", "")).toBeNull();
    expect(easternToInstant(null, "13:00")).toBeNull();
    expect(easternToInstant("12/13/2026", "13:00")).toBeNull();
  });
});
