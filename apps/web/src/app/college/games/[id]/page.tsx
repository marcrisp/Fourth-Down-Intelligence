import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCollegeGame } from "@/data/college";
import { formatRecord } from "@/lib/records";
import { formatKickoff, formatKickoffDate, formatTimestamp } from "@/lib/time";

export default function Page({ params }: PageProps<"/college/games/[id]">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading game…</p>}>
        <Game params={params} />
      </Suspense>
    </main>
  );
}

async function Game({ params }: { params: PageProps<"/college/games/[id]">["params"] }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const g = await getCollegeGame(id);
  if (!g) notFound();
  const final = g.status === "final";
  const when = final ? "Final" : g.kickoffTbd ? formatKickoffDate(g.kickoffAt) : formatKickoff(g.kickoffAt);
  const stage = g.notes ?? (g.gameType === "POST" ? "Postseason" : `Week ${g.week}`);
  return (
    <>
      <div className="scoreboard">
        <h1 className="vh">{g.awayName} {g.neutralSite ? "vs" : "at"} {g.homeName}, {g.season} {stage}</h1>
        <p className="label">{g.season} · {stage} · {when}{g.divisionGame ? " · Conference game" : ""}</p>
        <div className="scoreboard__teams">
          <Side id={g.awayAbbr} name={g.awayName} color={g.awayColor} rec={formatRecord(g.awayRecord)} score={g.awayScore} rank={g.awayRank} />
          <span className="scoreboard__at" aria-hidden="true">{g.neutralSite ? "vs" : "@"}</span>
          <Side id={g.homeAbbr} name={g.homeName} color={g.homeColor} rec={formatRecord(g.homeRecord)} score={g.homeScore} rank={g.homeRank} />
        </div>
        <p className="muted small">{g.venueName ?? "Venue not reported"}{g.neutralSite ? " (neutral site)" : ""}</p>
      </div>
      <div className="grid-2">
        <section className="panel" aria-labelledby="h2h-h">
          <header><h2 id="h2h-h">Head to head</h2><span className="label">Imported seasons only</span></header>
          {g.h2h.length === 0 ? <div className="body muted">No other meetings in the imported seasons.</div> : (
            <ul className="plain body">
              {g.h2h.map((m) => (
                <li key={m.id}><Link href={`/college/games/${m.slug}`}><span className="mono dim">{m.season} {m.gameType === "POST" ? "Post" : `W${m.week}`}</span> {m.awayName} {m.awayScore}, {m.homeName} {m.homeScore}</Link></li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel" aria-labelledby="log-h">
          <header><h2 id="log-h">Change log</h2></header>
          <ul className="plain body small">
            {g.history.map((s) => (
              <li key={s.id}><span className="dim">{formatTimestamp(s.capturedAt)}</span> · {s.status}{s.status === "final" ? ` ${s.awayScore}-${s.homeScore}` : ""}</li>
            ))}
          </ul>
          <p className="table-note">Lines, box scores and player stats for college games arrive in Phases 2 and 4.</p>
        </section>
      </div>
    </>
  );
}

function Side({ id, name, color, rec, score, rank }: { id: string; name: string; color: string | null; rec: string; score: number | null; rank: number | null }) {
  return (
    <div className="side" style={{ ["--c" as string]: color ?? undefined }}>
      <Link href={`/college/teams/${id.replace(/^cfbd-/, "")}`} className="side__name">{rank ? <span className="rank big">{rank}</span> : null}{name}</Link>
      <span className="mono dim">{rec}</span>
      <span className="side__score num">{score ?? "–"}</span>
    </div>
  );
}
