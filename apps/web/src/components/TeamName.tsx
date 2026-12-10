import type { ReactNode } from "react";
import { TEAM_FONTS } from "@/fonts";
import { readableTeamColor } from "@/lib/team-color";

/**
 * A team named in a headline: set in the team's colour (lightened only as far as AA needs) and,
 * with `display`, in its own face (an NFL team font, else the collegiate fallback).
 */
export function TeamName({ name, color, abbr, display = false, children }: {
  name?: string;
  color: string | null | undefined;
  /** NFL abbreviation, for the team's own font. College teams leave it out. */
  abbr?: string | null;
  display?: boolean;
  children?: ReactNode;
}) {
  const c = readableTeamColor(color);
  const font = display ? (abbr && TEAM_FONTS.has(abbr) ? `var(--font-team-${abbr.toLowerCase()})` : "var(--font-team)") : undefined;
  return (
    <span className={`team-name${display ? " team-name--display" : ""}`} style={{ color: c ?? undefined, ["--team-font" as string]: font }}>
      {children ?? name}
    </span>
  );
}
