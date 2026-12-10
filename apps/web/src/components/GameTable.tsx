import Link from "next/link";
import { TeamHelmet } from "@/components/TeamMark";
import type { GameListItem } from "@/data/nfl";
import type { OddsRow } from "@/data/nfl";
import { formatSpread, formatTotal } from "@/lib/lines";
import { formatRecord, type TeamRecord } from "@/lib/records";
import { formatKickoff, formatKickoffDate } from "@/lib/time";
import { Chip, DataTable } from "@/components/ui";

const TYPE_LABEL: Record<string, string> = { REG: "", WC: "Wild Card", DIV: "Divisional", CON: "Conference", SB: "Super Bowl", POST: "Postseason" };

/** The fields the table needs; NFL and college game rows both satisfy it. */
type Row = Pick<GameListItem, "id" | "slug" | "gameType" | "kickoffAt" | "status" | "homeScore" | "awayScore" | "overtime" | "neutralSite"
  | "homeId" | "homeAbbr" | "homeName" | "homeNick" | "homeColor" | "awayId" | "awayAbbr" | "awayName" | "awayNick" | "awayColor">
  & { odds: OddsRow | null; kickoffTbd?: boolean; notes?: string | null };

export function GameTable({ games, records, caption, showLines = true, league = "nfl", ranks }: {
  games: Row[];
  records: Map<number, TeamRecord>;
  caption: string;
  showLines?: boolean;
  league?: "nfl" | "college";
  /** Poll rank by team id, shown before the name (college). */
  ranks?: Map<number, number>;
}) {
  const teamHref = (abbr: string) => (league === "nfl" ? `/nfl/teams/${abbr}` : `/college/teams/${abbr.replace(/^cfbd-/, "")}`);
  const gameHref = (slug: string) => (league === "nfl" ? `/nfl/games/${slug}` : `/college/games/${slug}`);
  if (games.length === 0) return <p className="muted">No games found.</p>;
  return (
    <DataTable caption={<>{caption}</>} className="games">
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
                    <TeamCell abbr={league === "nfl" ? g.awayAbbr : null} href={teamHref(g.awayAbbr)} rank={ranks?.get(g.awayId)} name={g.awayNick ?? g.awayName} color={g.awayColor} rec={records.get(g.awayId)} won={awayWon} score={g.awayScore} />
                    <TeamCell abbr={league === "nfl" ? g.homeAbbr : null} href={teamHref(g.homeAbbr)} rank={ranks?.get(g.homeId)} name={g.homeNick ?? g.homeName} color={g.homeColor} rec={records.get(g.homeId)} won={homeWon} score={g.homeScore} at={!g.neutralSite} />
                  </div>
                </td>
                <td>
                  {final ? (
                    <Chip tone="ok">Final{g.overtime ? " / OT" : ""}</Chip>
                  ) : (
                    <span className="mono">{g.kickoffTbd ? formatKickoffDate(g.kickoffAt) : formatKickoff(g.kickoffAt)}</span>
                  )}
                  {g.notes ? <span className="chip" style={{ marginLeft: "0.4rem" }}>{g.notes}</span> : TYPE_LABEL[g.gameType] ? <span className="chip" style={{ marginLeft: "0.4rem" }}>{TYPE_LABEL[g.gameType]}</span> : null}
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
                <td><Link href={gameHref(g.slug)} aria-label={`${g.awayName} at ${g.homeName}, game details`}>Details</Link></td>
              </tr>
            );
          })}
        </tbody>
    </DataTable>
  );
}

function TeamCell({ abbr, href, name, color, rec, won, score, at, rank }: {
  abbr: string | null; href: string; name: string; color: string | null; rec?: TeamRecord; won: boolean; score: number | null; at?: boolean; rank?: number;
}) {
  return (
    <div className={`matchup__team${won ? " is-won" : ""}`}>
      <TeamHelmet abbr={abbr} color={color} />
      <span className="matchup__at dim" aria-hidden="true">{at ? "@" : ""}</span>
      <Link href={href} className="matchup__name">{rank ? <span className="rank">{rank}</span> : null}{name}</Link>
      <span className="dim mono">{formatRecord(rec)}</span>
      <span className="matchup__score mono">{score ?? ""}</span>
    </div>
  );
}
