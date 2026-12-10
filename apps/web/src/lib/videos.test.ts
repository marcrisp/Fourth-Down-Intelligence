import { describe, expect, it } from "vitest";
import { parseFeed, pickHot, type Video } from "./videos";

const entry = (id: string, title: string, published: string, views?: number) =>
  `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><published>${published}</published>${views === undefined ? "" : `<media:group><media:community><media:statistics views="${views}"/></media:community></media:group>`}</entry>`;

describe("parseFeed", () => {
  it("reads id, title, date and views, and decodes entities", () => {
    const xml = `<feed><title>Chan</title>${entry("abcdefghijk", "Ravens &amp; Steelers &#39;film&#39;", "2026-12-08T10:00:00+00:00", 1200)}</feed>`;
    expect(parseFeed(xml, "Chan", "nfl")).toEqual([
      { id: "abcdefghijk", title: "Ravens & Steelers 'film'", published: new Date("2026-12-08T10:00:00Z"), views: 1200, channel: "Chan", league: "nfl" },
    ]);
  });
  it("skips Shorts", () => {
    const shortEntry = entry("abcdefghijk", "clip", "2026-12-08T10:00:00Z").replace("<title>", '<link rel="alternate" href="https://www.youtube.com/shorts/abcdefghijk"/><title>');
    expect(parseFeed(shortEntry, "C", "nfl")).toEqual([]);
  });
  it("drops entries with a bad id or date", () => {
    const xml = entry("short", "x", "2026-12-08T10:00:00Z") + entry("abcdefghijk", "y", "not a date");
    expect(parseFeed(xml, "C", "nfl")).toEqual([]);
  });
});

describe("pickHot", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const v = (id: string, daysAgo: number, views: number | null): Video => ({
    id, title: id, published: new Date(now.getTime() - daysAgo * 86_400_000), views, channel: `ch-${id}`, league: "nfl",
  });
  it("ranks this week's videos by views", () => {
    const out = pickHot([v("a", 1, 10), v("b", 2, 500), v("c", 3, 50), v("d", 6, 5), v("old", 9, 9999)], now);
    expect(out.thisWeek).toBe(true);
    expect(out.videos.map((x) => x.id)).toEqual(["b", "c", "a", "d"]);
  });
  it("widens the window and says so when the week is thin", () => {
    const out = pickHot([v("a", 1, 10), v("b", 12, 500), v("too-old", 30, 1)], now);
    expect(out.thisWeek).toBe(false);
    expect(out.videos.map((x) => x.id)).toEqual(["b", "a"]);
  });
  it("takes at most two videos from one channel", () => {
    const many = [1, 2, 3, 4].map((n) => ({ ...v(`p${n}`, 1, 100 - n), channel: "pate" }));
    const out = pickHot([...many, { ...v("k", 2, 1), channel: "klatt" }], now, { min: 1 });
    expect(out.videos.map((x) => x.id)).toEqual(["p1", "p2", "k"]);
  });
  it("ignores videos dated in the future", () => {
    expect(pickHot([v("future", -1, 100)], now, { min: 1 }).videos).toEqual([]);
  });
});
