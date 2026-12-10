import localFont from "next/font/local";

/*
 * Football display fonts, self-hosted from the owner's font collection (licences: docs/ASSETS.md "Fonts",
 * credits at /credits). Only the base display face is preloaded; team faces load the first time a page
 * names that team.
 */

/** Collegiate block for headings site-wide. */
// unicode-range keeps each face to the characters it really draws; anything else (–, →, ·, ’)
// falls through to the next font in the stack instead of showing the face's placeholder box.
export const displayFont = localFont({
  src: "./indian-steeds.otf", variable: "--font-display-athletic", display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+0020-007E" }],
});

/** Fallback face for any team without its own font (most NFL clubs and every college team). */
export const teamGeneric = localFont({ src: "./killer-college.ttf", variable: "--font-team", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });

// next/font needs literal options, so each face is spelled out.
export const teamDet = localFont({ src: "./team-det.ttf", variable: "--font-team-det", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });
export const teamJax = localFont({ src: "./team-jax.ttf", variable: "--font-team-jax", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });
export const teamLac = localFont({ src: "./team-lac.ttf", variable: "--font-team-lac", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });
export const teamMia = localFont({ src: "./team-mia.ttf", variable: "--font-team-mia", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });
export const teamMin = localFont({ src: "./team-min.ttf", variable: "--font-team-min", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });
export const teamPhi = localFont({ src: "./team-phi.otf", variable: "--font-team-phi", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });
export const teamSea = localFont({ src: "./team-sea.ttf", variable: "--font-team-sea", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });
export const teamTb = localFont({ src: "./team-tb.ttf", variable: "--font-team-tb", display: "swap", preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0030-0039, U+0041-005A, U+0061-007A" }] });

/** Every font's CSS variable class, for <html>. */
export const fontVariables = [displayFont, teamGeneric, teamDet, teamJax, teamLac, teamMia, teamMin, teamPhi, teamSea, teamTb].map((f) => f.variable).join(" ");

/** NFL abbreviations with their own face; anything else uses --font-team. */
export const TEAM_FONTS = new Set(["DET", "JAX", "LAC", "MIA", "MIN", "PHI", "SEA", "TB"]);
