import { describe, expect, it } from "vitest";
import { contrast, PANEL, readableTeamColor } from "./team-color";

describe("readableTeamColor", () => {
  it("keeps a colour that already reads and lightens one that doesn't, staying on hue", () => {
    expect(readableTeamColor("#ffb612")).toBe("#ffb612");
    const georgia = readableTeamColor("#BA0C2F")!;
    expect(contrast(georgia, PANEL)).toBeGreaterThanOrEqual(4.5);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(georgia.slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g);
    expect(r).toBeGreaterThan(b);
  });
  it("lifts a dark navy to AA", () => {
    expect(contrast(readableTeamColor("#002244")!, PANEL)).toBeGreaterThanOrEqual(4.5);
  });
  it("accepts colours without a hash and rejects junk", () => {
    expect(readableTeamColor("ffb612")).toBe("#ffb612");
    expect(readableTeamColor(null)).toBeNull();
    expect(readableTeamColor("red")).toBeNull();
  });
});
