/** An honest empty state: says what is missing and why, never fills the gap with placeholder data. */
export function Unavailable({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="notice" role="note">
      <div>
        <strong>{title}</strong>
        <div>{children}</div>
      </div>
    </div>
  );
}
