import type { ReactNode } from "react";

export type ChipTone = "neutral" | "ok" | "warn" | "accent";

/** Small status label. Tone carries meaning: ok = final/success, warn = failed/stale, accent = link/highlight. */
export function Chip({ tone = "neutral", children, className }: { tone?: ChipTone; children: ReactNode; className?: string }) {
  const toneClass = tone === "neutral" ? "" : ` chip--${tone}`;
  return <span className={`chip${toneClass}${className ? ` ${className}` : ""}`}>{children}</span>;
}
