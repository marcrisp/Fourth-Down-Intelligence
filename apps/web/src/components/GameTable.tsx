import Link from "next/link";
import type { GameListItem } from "@/data/nfl";
import { formatSpread, formatTotal } from "@/lib/lines";
import { formatRecord, type TeamRecord } from "@/lib/records";
import { formatKickoff } from "@/lib/time";

const TYPE_LABEL: Record<string, string> = { REG: "", WC: "Wild Card", DIV: "Divisional", CON: "Conference", SB: "Super Bowl" };

export function GameTable({ games, records, caption, showLines = true }: {
  games: GameListItem[];
  records: Map<number, TeamRecord>;
  caption: string;
  showLines?: boolean;
}) {
  if (games.length === 0) return <p className="muted">No games found.</p>;
  return (
    <div className="scroll-x">
      <table className="table games">
        <caption className="vh">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Matchup</th>
            <th scope="col">Kickoff / Result</th>
            {showLines && <th scope="col">Line <span className="dim">(published)</span></th>}
            <th scope="col" className="vh">Details</th>
          </tr>
        </thead>
        <tbody>
          {games.map((g) => {
            const final = g.status === "final";
            const awayWon = final && (g.awayScore ?? 0) > (g.homeScore ?? 0);
            const homeWon = final && (g.homeScore ?? 0) > (g.awayScore ?? 0);
            return (
              <tr key={g.id}>
                <td>
                  <div className="matchup">
                    <TeamCell abbr={g.awayAbbr} name={g.awayNick ?? g.awayName} color={g.awayColor} rec={records.get(g.awayId)} won={awayWon} score={g.awayScore} />
                    <TeamCell abbr={g.homeAbbr} name={g.homeNick ?? g.homeName} color={g.homeColor} rec={records.get(g.homeId)} won={homeWon} score={g.homeScore} at={!g.neutralSite} />
                  </div>
                </td>
                <td>
                  {final ? (
                    <span className="chip chip--ok">Final{g.overtime ? " / OT" : ""}</span>
                  ) : (
                    <span className="mono">{formatKickoff(g.kickoffAt)}</span>
                  )}
                  {TYPE_LABEL[g.gameType] ? <span className="chip" style={{ marginLeft: "0.4rem" }}>{TYPE_LABEL[g.gameType]}</span> : null}
                </td>
                {showLines && (
                  <td className="mono">
                    {g.odds ? (
                      <>
                        {formatSpread(g.odds.spreadLine, g.homeAbbr, g.awayAbbr) ?? "n/a"}
                        <span className="dim"> · {formatTotal(g.odds.totalLine) ?? "no total"}</span>
                      </>
                    ) : (
                      <span className="dim">No line published</span>
                    )}
                  </td>
                )}
                <td><Link href={`/nfl/games/${g.slug}`} aria-label={`${g.awayName} at ${g.homeName}, game details`}>Details</Link></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TeamCell({ abbr, name, color, rec, won, score, at }: {
  abbr: string; name: string; color: string | null; rec?: TeamRecord; won: boolean; score: number | null; at?: boolean;
}) {
  return (
    <div className={`matchup__team${won ? " is-won" : ""}`}>
      <span className="team-dot" style={{ ["--c" as string]: color ?? undefined }} aria-hidden="true" />
      <span className="matchup__at dim" aria-hidden="true">{at ? "@" : ""}</span>
      <Link href={`/nfl/teams/${abbr}`} className="matchup__name">{name}</Link>
      <span className="dim mono">{formatRecord(rec)}</span>
      <span className="matchup__score mono">{score ?? ""}</span>
    </div>
  );
}
