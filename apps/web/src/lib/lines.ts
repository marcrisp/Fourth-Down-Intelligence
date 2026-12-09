/** Display helpers for published betting lines. Formatting only: no modelling here. */

/** spreadLine is from the home team's perspective: positive means the home team is favored. */
export function formatSpread(spreadLine: number | null, homeAbbr: string, awayAbbr: string): string | null {
  if (spreadLine === null) return null;
  if (spreadLine === 0) return "Pick'em";
  const fav = spreadLine > 0 ? homeAbbr : awayAbbr;
  return `${fav} −${trim(Math.abs(spreadLine))}`;
}

export function formatTotal(total: number | null): string | null {
  return total === null ? null : `O/U ${trim(total)}`;
}

export function formatMoneyline(ml: number | null): string | null {
  if (ml === null) return null;
  return ml > 0 ? `+${ml}` : `−${Math.abs(ml)}`;
}

/** Final margin against the published spread, from the home side. Null until the game is final. */
export function atsResult(homeScore: number | null, awayScore: number | null, spreadLine: number | null): "home" | "away" | "push" | null {
  if (homeScore === null || awayScore === null || spreadLine === null) return null;
  const margin = homeScore - awayScore - spreadLine;
  return margin > 0 ? "home" : margin < 0 ? "away" : "push";
}

const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
