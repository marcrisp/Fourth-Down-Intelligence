import Image from "next/image";

/**
 * Official NFL team art (assets/logos/README.md, PR #166): the primary logo at /logos/nfl/<ABBR>.svg
 * and a helmet at /logos/nfl/helmets/<ABBR>.webp, converted from each team's pack. Decorative: the team
 * name always sits beside it. Teams without art (college, future renames) fall back to the colour dot.
 */
const NFL = new Set(["ARI", "ATL", "BAL", "BUF", "CAR", "CHI", "CIN", "CLE", "DAL", "DEN", "DET", "GB", "HOU", "IND", "JAX", "KC", "LA", "LAC", "LV", "MIA", "MIN", "NE", "NO", "NYG", "NYJ", "PHI", "PIT", "SEA", "SF", "TB", "TEN", "WAS"]);
/** The three packs without helmet art use the primary logo instead. */
const NO_HELMET = new Set(["ARI", "CAR", "CLE"]);

export const hasTeamMark = (abbr: string | null | undefined): abbr is string => !!abbr && NFL.has(abbr);
const logoSrc = (abbr: string) => `/logos/nfl/${abbr}.svg`;

const Dot = ({ color }: { color?: string | null }) => <span className="team-dot" style={{ ["--c" as string]: color ?? undefined }} aria-hidden="true" />;

/** Small helmet for schedules, tables and the banner. */
export function TeamHelmet({ abbr, color, size = 24 }: { abbr: string | null | undefined; color?: string | null; size?: number }) {
  if (!hasTeamMark(abbr)) return <Dot color={color} />;
  if (NO_HELMET.has(abbr)) return <TeamLogo abbr={abbr} size={size} />;
  return <Image className="team-helmet" src={`/logos/nfl/helmets/${abbr}.webp`} alt="" width={size} height={size} />;
}

/** The primary logo at any size: lists, scoreboards, page heads. */
export function TeamLogo({ abbr, color, size = 24, className }: { abbr: string | null | undefined; color?: string | null; size?: number; className?: string }) {
  if (!hasTeamMark(abbr)) return <Dot color={color} />;
  return <Image className={`team-logo${className ? ` ${className}` : ""}`} src={logoSrc(abbr)} alt="" width={size} height={size} unoptimized />;
}

/** The large logo on a soft tile, for headlines about one team. */
export function TeamBadge({ abbr, className }: { abbr: string; className?: string }) {
  if (!hasTeamMark(abbr)) return null;
  return (
    <span className={`team-badge${className ? ` ${className}` : ""}`} aria-hidden="true">
      <Image src={logoSrc(abbr)} alt="" width={160} height={160} unoptimized />
    </span>
  );
}
