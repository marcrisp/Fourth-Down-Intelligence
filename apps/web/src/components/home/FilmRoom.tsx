import { FILM_CHANNELS } from "@/lib/media";

/**
 * FILM ROOM: links out to YouTube channels that break down game film, grouped by league.
 * Channels only (not single videos), so links stay current; each one was checked on youtube.com.
 */
export function FilmRoom({ league }: { league: "all" | "nfl" | "college" }) {
  const groups = [
    { id: "nfl" as const, label: "NFL film" },
    { id: "college" as const, label: "College film" },
  ].filter((g) => league === "all" || league === g.id);
  return (
    <div className="film">
      {groups.map((g) => (
        <div key={g.id} className="film__group">
          <h3 className="label">{g.label}</h3>
          <ul className="film__list">
            {FILM_CHANNELS.filter((c) => c.league === g.id).map((c) => (
              <li key={c.url}>
                <a className="film__card" href={c.url} target="_blank" rel="noopener noreferrer">
                  <svg className="film__play" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 5 3-5 3z" /></svg>
                  <span className="film__name">{c.name}</span>
                  <span className="film__about">{c.about}</span>
                  <span className="film__go">YouTube<span className="vh"> (opens in a new tab)</span> <span aria-hidden="true">↗</span></span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
