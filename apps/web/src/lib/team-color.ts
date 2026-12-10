/**
 * Team colours as text. A club's primary colour is kept when it is readable on the panel ground;
 * otherwise it is mixed toward white in small steps until it reaches WCAG AA (4.5:1), so Georgia
 * stays red and a navy club becomes a lighter navy instead of disappearing.
 */

/** The solid panel stop text sits on (--panel-solid in globals.css). */
export const PANEL = "#18181b";

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [lum(channels(a)), lum(channels(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

/** The team colour, lightened just enough to read on `bg`. Null for a missing or malformed colour. */
export function readableTeamColor(color: string | null | undefined, bg = PANEL, min = 4.5): string | null {
  if (!color) return null;
  const hex = color.startsWith("#") ? color : `#${color}`;
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return null;
  const base = channels(hex);
  for (let t = 0; t <= 1; t += 0.05) {
    const mixed = toHex(base.map((v) => v + (255 - v) * t));
    if (contrast(mixed, bg) >= min) return mixed;
  }
  return "#ffffff";
}
