import type { ReactNode } from "react";

/**
 * A titled section. `aside` sits opposite the title (a label, link or filter);
 * `note` is the small print under the content (sources, caveats).
 * Use `body` for padded content; omit it when the child is a DataTable.
 */
export function Panel({ title, id, aside, note, body, className, label, children }: {
  title?: ReactNode;
  id?: string;
  aside?: ReactNode;
  note?: ReactNode;
  body?: boolean;
  className?: string;
  /** Accessible name when there is no visible title. */
  label?: string;
  children?: ReactNode;
}) {
  const headingId = title && id ? `${id}-h` : undefined;
  return (
    <section className={`panel${className ? ` ${className}` : ""}`} aria-labelledby={headingId} aria-label={headingId ? undefined : label}>
      {title || aside ? (
        <header>
          {title ? <h2 id={headingId}>{title}</h2> : null}
          {aside}
        </header>
      ) : null}
      {body ? <div className="body">{children}</div> : children}
      {note ? <p className="table-note">{note}</p> : null}
    </section>
  );
}
