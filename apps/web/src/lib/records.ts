/**
 * Win-loss-tie records from final games. By default only the regular season
 * counts (NFL convention); college records also count postseason games.
 */
export interface RecordGame {
  homeTeamId: number;
  awayTeamId: number;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  gameType: string;
  divisionGame?: boolean;
}

export interface TeamRecord {
  wins: number;
  losses: number;
  ties: number;
  home: [number, number, number];
  away: [number, number, number];
  division: [number, number, number];
  pointsFor: number;
  pointsAgainst: number;
}

const empty = (): TeamRecord => ({
  wins: 0, losses: 0, ties: 0, home: [0, 0, 0], away: [0, 0, 0], division: [0, 0, 0], pointsFor: 0, pointsAgainst: 0,
});

export function computeRecords(games: RecordGame[], opts: { types?: string[] } = {}): Map<number, TeamRecord> {
  const types = new Set(opts.types ?? ["REG"]);
  const out = new Map<number, TeamRecord>();
  const get = (id: number) => {
    let r = out.get(id);
    if (!r) out.set(id, (r = empty()));
    return r;
  };
  for (const g of games) {
    if (g.status !== "final" || !types.has(g.gameType) || g.homeScore === null || g.awayScore === null) continue;
    const sides = [
      { r: get(g.homeTeamId), pf: g.homeScore, pa: g.awayScore, split: "home" as const },
      { r: get(g.awayTeamId), pf: g.awayScore, pa: g.homeScore, split: "away" as const },
    ];
    for (const { r, pf, pa, split } of sides) {
      const i = pf > pa ? 0 : pf < pa ? 1 : 2;
      if (i === 0) r.wins++;
      else if (i === 1) r.losses++;
      else r.ties++;
      r[split][i]++;
      if (g.divisionGame) r.division[i]++;
      r.pointsFor += pf;
      r.pointsAgainst += pa;
    }
  }
  return out;
}

/** NFL win percentage: ties count as half a win. */
export function winPct(r: Pick<TeamRecord, "wins" | "losses" | "ties">): number {
  const gp = r.wins + r.losses + r.ties;
  return gp === 0 ? 0 : (r.wins + r.ties / 2) / gp;
}

export function formatRecord(r: Pick<TeamRecord, "wins" | "losses" | "ties"> | undefined): string {
  if (!r) return "0-0";
  return r.ties ? `${r.wins}-${r.losses}-${r.ties}` : `${r.wins}-${r.losses}`;
}

export const formatSplit = (s: [number, number, number]) => (s[2] ? `${s[0]}-${s[1]}-${s[2]}` : `${s[0]}-${s[1]}`);
