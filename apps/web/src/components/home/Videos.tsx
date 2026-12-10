import Image from "next/image";
import { thumbUrl, watchUrl, type Video } from "@/lib/videos";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function ago(d: Date, now: Date) {
  const days = Math.floor((now.getTime() - d.getTime()) / 86_400_000);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

/** Breakdown video previews: thumbnail, title, channel, age and views; each opens the video on YouTube. */
export function Videos({ videos, now }: { videos: Video[]; now: Date }) {
  return (
    <ul className="videos">
      {videos.map((v) => (
        <li key={v.id}>
          <a className="video" href={watchUrl(v.id)} target="_blank" rel="noopener noreferrer">
            <span className="video__thumb">
              <Image src={thumbUrl(v.id)} alt="" fill sizes="(min-width: 1100px) 19rem, (min-width: 700px) 45vw, 90vw" />
              <svg className="video__play" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" /><path d="m10 8 6 4-6 4z" /></svg>
              <span className="video__league">{v.league === "nfl" ? "NFL" : "College"}</span>
            </span>
            <span className="video__title">{v.title}</span>
            <span className="video__meta">
              {v.channel} · {ago(v.published, now)}{v.views !== null ? ` · ${compact.format(v.views)} views` : ""}
              <span className="vh"> (opens YouTube in a new tab)</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
