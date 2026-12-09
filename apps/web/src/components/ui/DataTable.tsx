import type { ReactNode } from "react";

/** Horizontally scrollable table shell with the shared table styles. Children are <thead>/<tbody>. */
export function DataTable({ caption, visibleCaption, className, children }: {
  /** Always provide one: screen readers announce it. Hidden unless `visibleCaption`. */
  caption: ReactNode;
  visibleCaption?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="scroll-x">
      <table className={`table${className ? ` ${className}` : ""}`}>
        <caption className={visibleCaption ? "cap" : "vh"}>{caption}</caption>
        {children}
      </table>
    </div>
  );
}
