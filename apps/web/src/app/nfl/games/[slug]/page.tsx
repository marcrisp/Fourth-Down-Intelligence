import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Unavailable } from "@/components/Unavailable";
import { getGame, getHeadToHead } from "@/data/nfl";
import { atsResult, formatMoneyline, formatSpread, formatTotal } from "@/lib/lines";
import { formatRecord } from "@/lib/records";
import { formatKickoff, formatTimestamp } from "@/lib/time";

export default function GamePage({ params }: PageProps<"/nfl/games/[slug]">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading game…</p>}>
        <Game params={params} />
      </Suspense>
    </main>
  );
}

async function Game({ params }: { params: PageProps<"/nfl/games/[slug]">["params"] }) {
  const { slug } = await params;
  if (!/^\d{4}_\d{2}_[A-Z]{2,3}_[A-Z]{2,3}$/.test(slug)) notFound();
  const g = await getGame(slug);
  if (!g) notFound();
  const h2h = await getHeadToHead(g.homeId, g.awayId, g.id);
  const final = g.status === "final";
  const latestOdds = g.oddsHistory.at(-1) ?? null;
  const ats = latestOdds ? atsResult(g.homeScore, g.awayScore, latestOdds.spreadLine) : null;
  const stage = g.gameType === "REG" ? `Week ${g.week}` : ({ WC: "Wild Card", DIV: "Divisional round", CON: "Conference championship", SB: "Super Bowl" } as Record<string, string>)[g.gameType];

  return (
    <>
      <div className="scoreboard">
        <h1 className="vh">{g.awayName} {g.neutralSite ? "vs" : "at"} {g.homeName}, {g.season} {stage}</h1>
        <p className="label">{g.season} · {stage} · {final ? `Final${g.overtime ? " (OT)" : ""}` : formatKickoff(g.kickoffAt)}</p>
        <div className="scoreboard__teams">
          <Side abbr={g.awayAbbr} name={g.awayName} color={g.awayColor} rec={formatRecord(g.awayRecord)} score={g.awayScore} qb={g.awayQbName} qbId={g.awayQbPlayerId} coach={g.awayCoach} />
          <span className="scoreboard__at" aria-hidden="true">{g.neutralSite ? "vs" : "@"}</span>
          <Side abbr={g.homeAbbr} name={g.homeName} color={g.homeColor} rec={formatRecord(g.homeRecord)} score={g.homeScore} qb={g.homeQbName} qbId={g.homeQbPlayerId} coach={g.homeCoach} />
        </div>
        <p className="muted small">
          {g.venueName ?? "Venue not reported"}{g.neutralSite ? " (neutral site)" : ""}
          {g.roof ? ` · ${g.roof}` : ""}{g.surface ? ` · ${g.surface}` : ""}
          {g.tempF !== null ? ` · ${g.tempF}°F` : ""}{g.windMph !== null ? `, wind ${g.windMph} mph` : ""}
          {g.divisionGame ? " · Division game" : ""}
        </p>
        {!final && <p className="dim small">Quarterbacks and coaches listed for an upcoming game are the source&apos;s expected starters, not confirmed.</p>}
      </div>

      <div className="grid-2">
        <section className="panel" aria-labelledby="lines-h">
          <header><h2 id="lines-h">Published lines</h2><span className="label">Source: nflverse schedules</span></header>
          {latestOdds ? (
            <>
              <div className="scroll-x">
                <table className="table">
                  <thead><tr><th scope="col">Recorded</th><th scope="col">Spread</th><th scope="col">Total</th><th scope="col" className="r">{g.awayAbbr} ML</th><th scope="col" className="r">{g.homeAbbr} ML</th></tr></thead>
                  <tbody>
                    {g.oddsHistory.map((o) => (
                      <tr key={o.id}>
                        <td className="dim small">{formatTimestamp(o.capturedAt)}</td>
                        <td className="mono">{formatSpread(o.spreadLine, g.homeAbbr, g.awayAbbr) ?? "n/a"}</td>
                        <td className="mono">{formatTotal(o.totalLine) ?? "n/a"}</td>
                        <td className="mono r">{formatMoneyline(o.awayMoneyline) ?? "n/a"}</td>
                        <td className="mono r">{formatMoneyline(o.homeMoneyline) ?? "n/a"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {final && latestOdds.spreadLine !== null && (
                <p className="body small">
                  Against the published spread: {ats === "push" ? "push" : `${ats === "home" ? g.homeName : g.awayName} covered`}.
                  {latestOdds.totalLine !== null && g.homeScore !== null && g.awayScore !== null
                    ? ` Total ${g.homeScore + g.awayScore} vs ${latestOdds.totalLine}: ${g.homeScore + g.awayScore > latestOdds.totalLine ? "over" : g.homeScore + g.awayScore < latestOdds.totalLine ? "under" : "push"}.`
                    : ""}
                </p>
              )}
              <p className="table-note">
                One row per change we have recorded since import began, not a full tick-by-tick history. This is a single source, not a
                sportsbook comparison. Model probabilities, implied probability and line shopping arrive in Phase 4.
              </p>
            </>
          ) : (
            <div className="body"><Unavailable title="No line published for this game.">The source has no spread, total or moneyline for it.</Unavailable></div>
          )}
        </section>

        <section className="panel" aria-labelledby="h2h-h">
          <header><h2 id="h2h-h">Head to head</h2><span className="label">Imported seasons only</span></header>
          {h2h.length === 0 ? <div className="body muted">No earlier meetings in the imported seasons.</div> : (
            <ul className="plain body">
              {h2h.map((m) => (
                <li key={m.id}>
                  <Link href={`/nfl/games/${m.slug}`}>
                    <span className="mono dim">{m.season} W{m.week}</span> {m.awayAbbr} {m.awayScore}, {m.homeAbbr} {m.homeScore}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel" aria-labelledby="hist-h">
        <header><h2 id="hist-h">Change log</h2><span className="label">Status and score as recorded</span></header>
        <ul className="plain body small">
          {g.history.map((s) => (
            <li key={s.id}>
              <span className="dim">{formatTimestamp(s.capturedAt)}</span> · {s.status}
              {s.status === "final" ? ` ${g.awayAbbr} ${s.awayScore}, ${g.homeAbbr} ${s.homeScore}` : ` kickoff ${formatKickoff(s.kickoffAt)}`}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Side({ abbr, name, color, rec, score, qb, qbId, coach }: {
  abbr: string; name: string; color: string | null; rec: string; score: number | null; qb: string | null; qbId: number | null; coach: string | null;
}) {
  return (
    <div className="side" style={{ ["--c" as string]: color ?? undefined }}>
      <Link href={`/nfl/teams/${abbr}`} className="side__name">{name}</Link>
      <span className="mono dim">{rec}</span>
      <span className="side__score num">{score ?? "–"}</span>
      <span className="small muted">QB {qb ? (qbId ? <Link href={`/nfl/players/${qbId}`}>{qb}</Link> : qb) : "not reported"}</span>
      <span className="small muted">HC {coach ?? "not reported"}</span>
    </div>
  );
}
