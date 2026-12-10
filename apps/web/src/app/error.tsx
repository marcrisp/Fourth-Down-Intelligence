"use client";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="wrap">
      <h1>Data unavailable</h1>
      <p className="muted">Something went wrong loading this page, so no figures are shown rather than stale or partial ones.</p>
      <p><button className="btn" onClick={() => retry()}>Try again</button></p>
    </main>
  );
}
