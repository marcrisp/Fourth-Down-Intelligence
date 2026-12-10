import { cacheLife } from "next/cache";
import { FILM_CHANNELS } from "@/lib/media";
import { parseFeed, type Video } from "@/lib/videos";

/**
 * Recent uploads from every film-room channel, refreshed hourly. A channel whose feed fails is left
 * out; if every feed fails the call throws, so the section shows its error state instead of caching nothing.
 */
export async function getChannelVideos(): Promise<Video[]> {
  "use cache";
  cacheLife("hours");
  const results = await Promise.allSettled(
    FILM_CHANNELS.map(async (c) => {
      const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${c.channelId}`, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`${c.name} feed: HTTP ${res.status}`);
      return parseFeed(await res.text(), c.name, c.league);
    }),
  );
  if (results.every((r) => r.status === "rejected")) throw new Error("No YouTube channel feed could be loaded");
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}
