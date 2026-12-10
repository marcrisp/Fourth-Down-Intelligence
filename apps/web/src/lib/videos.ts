/**
 * This week's breakdown videos from the film-room channels' public YouTube feeds
 * (https://www.youtube.com/feeds/videos.xml?channel_id=…): no API key, real uploads only (ADR-0003).
 * Parsing and picking are pure so they can be tested without the network.
 */

export interface Video {
  id: string;
  title: string;
  published: Date;
  views: number | null;
  channel: string;
  league: "nfl" | "college";
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** Entries of one channel feed. Shorts are skipped (clips, not breakdowns); anything malformed is dropped, never guessed. */
export function parseFeed(xml: string, channel: string, league: Video["league"]): Video[] {
  const out: Video[] = [];
  for (const [, entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>([^<]*)<\/title>/)?.[1];
    const published = new Date(entry.match(/<published>([^<]+)<\/published>/)?.[1] ?? "");
    const views = entry.match(/<media:statistics views="(\d+)"/)?.[1];
    if (/<link rel="alternate" href="https:\/\/www\.youtube\.com\/shorts\//.test(entry)) continue;
    if (!id || !title || Number.isNaN(published.getTime())) continue;
    out.push({ id, title: decode(title).trim(), published, views: views ? Number(views) : null, channel, league });
  }
  return out;
}

/**
 * The most-watched videos of the last `days` days, at most `max` and at most `perChannel` from any one
 * channel, so one prolific show can't fill the row. If fewer than `min` qualify, the window
 * widens once to `fallbackDays` and `thisWeek` comes back false so the page can say "latest" instead.
 */
export function pickHot(videos: Video[], now: Date, { days = 7, fallbackDays = 21, min = 4, max = 8, perChannel = 2 } = {}) {
  const within = (d: number) => videos.filter((v) => now.getTime() - v.published.getTime() <= d * 86_400_000 && v.published <= now);
  const rank = (vs: Video[]) => {
    const taken = new Map<string, number>();
    return [...vs]
      .sort((a, b) => (b.views ?? -1) - (a.views ?? -1) || b.published.getTime() - a.published.getTime())
      .filter((v) => {
        const n = taken.get(v.channel) ?? 0;
        taken.set(v.channel, n + 1);
        return n < perChannel;
      })
      .slice(0, max);
  };
  const week = within(days);
  if (week.length >= min) return { videos: rank(week), thisWeek: true };
  return { videos: rank(within(fallbackDays)), thisWeek: false };
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const thumbUrl = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
