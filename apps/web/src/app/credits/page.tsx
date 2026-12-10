import { FILM_CHANNELS, FONTS, PHOTOS } from "@/lib/media";

export const metadata = { title: "Photo, font and video credits" };

/** Attribution for every outside photo (CC BY licences require it) and the film channels linked from the homepage. */
export default function CreditsPage() {
  return (
    <main className="wrap">
      <div className="page-head">
        <div>
          <h1>Photo, font and video credits</h1>
          <p>Photos are openly licensed from Wikimedia Commons, resized and re-encoded for the web. Video links go to the creators&apos; own YouTube channels.</p>
        </div>
      </div>
      <section className="panel" aria-labelledby="photos-h">
        <header><h2 id="photos-h">Photos</h2></header>
        <ul className="body credits">
          {Object.values(PHOTOS).map((p) => (
            <li key={p.src}>
              <a href={p.source}>{p.title}</a> by {p.author}, <a href={p.licenseUrl}>{p.license}</a>. Modified: resized and re-encoded as WebP{p.license.includes("SA") ? "; the modified copy is shared under the same licence" : ""}.
            </li>
          ))}
        </ul>
      </section>
      <section className="panel" aria-labelledby="logos-h">
        <header><h2 id="logos-h">Team logos</h2></header>
        <p className="body">NFL team logos and helmets are trademarks of the NFL and its clubs, shown to identify the teams. Files from <a href="https://freebiesupply.com/s/nfl-logos/">Freebie Supply</a>. Fourth Down Intelligence is not affiliated with the NFL or any team.</p>
      </section>
      <section className="panel" aria-labelledby="fonts-h">
        <header><h2 id="fonts-h">Fonts</h2></header>
        <ul className="body credits">
          {FONTS.map((f) => (
            <li key={f.name}><a href={f.source}>{f.name}</a>: {f.use}. {f.license}.</li>
          ))}
        </ul>
      </section>
      <section className="panel" aria-labelledby="film-h">
        <header><h2 id="film-h">Film room channels</h2></header>
        <ul className="body credits">
          {FILM_CHANNELS.map((c) => (
            <li key={c.url}><a href={c.url}>{c.name}</a> ({c.league === "nfl" ? "NFL" : "College"}): {c.about} Not affiliated with Fourth Down Intelligence.</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
