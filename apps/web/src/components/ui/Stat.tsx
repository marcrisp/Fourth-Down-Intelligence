import type { ReactNode } from "react";

/** A grid of label/value facts (records, bio, splits). Values must come from data, never placeholders. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <dl className="facts">{children}</dl>;
}

export function Stat({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
