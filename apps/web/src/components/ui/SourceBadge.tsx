import type { ReactNode } from "react";
import { Timestamp } from "./Timestamp";

/** Where a figure came from and when we recorded it. Attach to every sourced figure or table. */
export function SourceBadge({ source, href, at, children }: { source: string; href?: string; at?: Date | string | null; children?: ReactNode }) {
  return (
    <span className="label source-badge">
      Source: {href ? <a href={href}>{source}</a> : source}
      {at !== undefined ? <> · <Timestamp date={at} /></> : null}
      {children}
    </span>
  );
}
