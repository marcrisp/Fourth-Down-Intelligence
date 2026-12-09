import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap">
      <h1>Not found</h1>
      <p className="muted">That team, player or game isn&apos;t in the imported data. <Link href="/nfl">Back to the NFL</Link>.</p>
    </main>
  );
}
