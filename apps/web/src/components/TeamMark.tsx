import Image from "next/image";

/**
 * NFL team marks cut from the fan logo pack (Logo Pieces/NFL logo inspo.webp, docs/ASSETS.md "Team marks"):
 * a small helmet for schedules and a large badge for headlines. Decorative: the team name always sits beside it.
 * Teams the pack doesn't cover (college, renamed franchises) fall back to the colour dot.
 */
const NFL = new Set(["ARI", "ATL", "BAL", "BUF", "CAR", "CHI", "CIN", "CLE", "DAL", "DEN", "DET", "GB", "HOU", "IND", "JAX", "KC", "LA", "LAC", "LV", "MIA", "MIN", "NE", "NO", "NYG", "NYJ", "PHI", "PIT", "SEA", "SF", "TB", "TEN", "WAS"]);

export const hasTeamMark = (abbr: string | null | undefined) => !!abbr && NFL.has(abbr);

export function TeamHelmet({ abbr, color, size = 24 }: { abbr: string | null | undefined; color?: string | null; size?: number }) {
  if (!hasTeamMark(abbr)) return <span className="team-dot" style={{ ["--c" as string]: color ?? undefined }} aria-hidden="true" />;
  return <Image className="team-helmet" src={`/teams/${abbr!.toLowerCase()}-helmet.webp`} alt="" width={size} height={Math.round((size * 48) / 54)} />;
}

export function TeamBadge({ abbr, className }: { abbr: string; className?: string }) {
  if (!hasTeamMark(abbr)) return null;
  return <Image className={`team-badge${className ? ` ${className}` : ""}`} src={`/teams/${abbr.toLowerCase()}-badge.webp`} alt="" width={142} height={105} />;
}
