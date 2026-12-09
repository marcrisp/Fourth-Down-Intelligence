import { describe, expect, it } from "vitest";
import { atsResult, formatMoneyline, formatSpread, formatTotal } from "./lines";

describe("lines", () => {
  it("shows the favorite with a minus sign", () => {
    expect(formatSpread(3, "SEA", "NE")).toBe("SEA −3");
    expect(formatSpread(-2.5, "NYJ", "DEN")).toBe("DEN −2.5");
    expect(formatSpread(0, "A", "B")).toBe("Pick'em");
    expect(formatSpread(null, "A", "B")).toBeNull();
  });
  it("formats totals and moneylines", () => {
    expect(formatTotal(44.5)).toBe("O/U 44.5");
    expect(formatMoneyline(140)).toBe("+140");
    expect(formatMoneyline(-166)).toBe("−166");
  });
  it("grades against the spread only when final", () => {
    expect(atsResult(13, 10, 3)).toBe("push");
    expect(atsResult(20, 10, 3)).toBe("home");
    expect(atsResult(null, 10, 3)).toBeNull();
  });
});
