/**
 * Homepage headlines derived from imported games and polls. Pure functions over rows the
 * pages already load: every headline points at a real result, line or poll release (ADR-0003).
 */

interface HeadlineGame {
  id: number;
  homeId: number;
  awayId: number;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  overtime: boolean | null;
  odds: { spreadLine: number | null } | null;
}

type Side = "home" | "away";
const isFinal = (g: HeadlineGame) => g.status === "final" && g.homeScore !== null && g.awayScore !== null;

/** Finals the published underdog won. spreadLine is home-perspective: positive = home favored. Biggest spread first. */
export function upsets<G extends HeadlineGame>(games: G[]): { game: G; spread: number; winner: Side }[] {
  const out: { game: G; spread: number; winner: Side }[] = [];
  for (const g of games) {
    const line = g.odds?.spreadLine ?? null;
    if (!isFinal(g) || line === null || line === 0 || g.homeScore === g.awayScore) continue;
    const winner: Side = g.homeScore! > g.awayScore! ? "home" : "away";
    const favorite: Side = line > 0 ? "home" : "away";
    if (winner !== favorite) out.push({ game: g, spread: Math.abs(line), winner });
  }
  return out.sort((a, b) => b.spread - a.spread);
}

/** Finals decided by one score (8 points) or less, or in overtime. Tightest first. */
export function closeFinishes<G extends HeadlineGame>(games: G[]): { game: G; margin: number }[] {
  return games
    .filter(isFinal)
    .map((g) => ({ game: g, margin: Math.abs(g.homeScore! - g.awayScore!) }))
    .filter((c) => c.margin <= 8 || c.game.overtime)
    .sort((a, b) => a.margin - b.margin);
}

interface RankEntry { teamId: number; rank: number | null }
export interface PollMove { teamId: number; from: number | null; to: number | null; places: number }

/**
 * Movement between two releases of the same poll. A team new to the poll counts as rising from 26th;
 * a team that dropped out counts as falling to 26th, so entries and exits sort alongside real moves.
 */
export function pollMovers(current: RankEntry[], previous: RankEntry[] | null): { risers: PollMove[]; fallers: PollMove[] } {
  if (!previous) return { risers: [], fallers: [] };
  const OUT = 26;
  const before = new Map(previous.filter((e) => e.rank !== null).map((e) => [e.teamId, e.rank!]));
  const now = new Map(current.filter((e) => e.rank !== null).map((e) => [e.teamId, e.rank!]));
  const moves: PollMove[] = [];
  for (const id of new Set([...before.keys(), ...now.keys()])) {
    const from = before.get(id) ?? null;
    const to = now.get(id) ?? null;
    const places = (from ?? OUT) - (to ?? OUT);
    if (places !== 0) moves.push({ teamId: id, from, to, places });
  }
  return {
    risers: moves.filter((m) => m.places > 0).sort((a, b) => b.places - a.places || (a.to ?? OUT) - (b.to ?? OUT)),
    fallers: moves.filter((m) => m.places < 0).sort((a, b) => a.places - b.places || (a.from ?? OUT) - (b.from ?? OUT)),
  };
}

/** The scheduled game between two ranked teams with the best (lowest) combined rank. */
export function topRankedMatchup<G extends HeadlineGame>(games: G[], ranks: Map<number, number>): { game: G; homeRank: number; awayRank: number } | null {
  let best: { game: G; homeRank: number; awayRank: number } | null = null;
  for (const g of games) {
    const homeRank = ranks.get(g.homeId);
    const awayRank = ranks.get(g.awayId);
    if (g.status !== "scheduled" || homeRank === undefined || awayRank === undefined) continue;
    if (!best || homeRank + awayRank < best.homeRank + best.awayRank) best = { game: g, homeRank, awayRank };
  }
  return best;
}

const ROUNDS: Record<string, string> = { WC: "Wild Card", DIV: "Divisional round", CON: "Conference championships", SB: "Super Bowl", POST: "Postseason" };

/** "Week 14" in the regular season; the round name after it (nflverse WC/DIV/CON/SB, CFBD POST), never a playoff week number. */
export function stageLabel(gameType: string, week: number): string {
  return gameType === "REG" ? `Week ${week}` : ROUNDS[gameType] ?? "Postseason";
}

/** A poll release named for people: "week 15", or "postseason" for the final release. */
export const releaseLabel = (r: { seasonType: string; week: number }) => (r.seasonType === "postseason" ? "postseason" : `week ${r.week}`);

/** The newest release among the given polls: postseason beats regular season, then later week; on the same week the first-named poll wins. */
export function newestRelease<P extends { poll: string; seasonType: string; week: number }>(polls: P[], names: string[]): P | null {
  const key = (p: P) => [p.seasonType === "postseason" ? 1 : 0, p.week, -names.indexOf(p.poll)];
  let best: P | null = null;
  for (const p of polls.filter((x) => names.includes(x.poll))) {
    if (!best) { best = p; continue; }
    const [a, b] = [key(p), key(best)];
    const i = a.findIndex((v, j) => v !== b[j]);
    if (i >= 0 && a[i] > b[i]) best = p;
  }
  return best;
}
