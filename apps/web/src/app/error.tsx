"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="wrap">
      <h1>Data unavailable</h1>
      <p className="muted">Something went wrong loading this page, so no figures are shown rather than stale or partial ones.</p>
      <p><button className="btn" onClick={() => reset()}>Try again</button></p>
    </main>
  );
}
