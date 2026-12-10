import { formatKickoff, formatTimestamp } from "@/lib/time";

/** A machine-readable time shown in Eastern time. `kind="kickoff"` uses the game-time format. */
export function Timestamp({ date, kind = "updated", fallback = "never", className }: {
  date: Date | string | null | undefined;
  kind?: "updated" | "kickoff";
  fallback?: string;
  className?: string;
}) {
  const d = date == null ? null : date instanceof Date ? date : new Date(date);
  if (!d || Number.isNaN(d.getTime())) return <span className={className}>{fallback}</span>;
  return (
    <time dateTime={d.toISOString()} className={className}>
      {kind === "kickoff" ? formatKickoff(d) : formatTimestamp(d)}
    </time>
  );
}
