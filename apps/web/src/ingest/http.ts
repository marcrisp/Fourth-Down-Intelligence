/**
 * Fetch with timeout, retries and backoff. Retries network errors, 429 and 5xx;
 * honours Retry-After. Anything else fails immediately: a 404 will not fix itself.
 */
export class FetchError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export interface FetchOptions {
  retries?: number;
  timeoutMs?: number;
  baseDelayMs?: number;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function fetchText(url: string, opts: FetchOptions = {}): Promise<string> {
  const { retries = 3, timeoutMs = 30_000, baseDelayMs = 1_000, fetchImpl = fetch, sleep = defaultSleep } = opts;
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        signal: ctrl.signal,
        headers: { "user-agent": "FourthDownIntelligence/0.1 (+https://github.com/marcrisp/Fourth-Down-Intelligence)", ...opts.headers },
        redirect: "follow",
      });
      if (res.ok) return await res.text();
      const retryable = res.status === 429 || res.status >= 500;
      lastError = new FetchError(`GET ${url} failed: HTTP ${res.status}`, res.status);
      if (!retryable) throw lastError;
      const retryAfter = Number(res.headers.get("retry-after"));
      if (attempt < retries) await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : baseDelayMs * 2 ** attempt);
    } catch (err) {
      if (err instanceof FetchError && err.status && err.status !== 429 && err.status < 500) throw err;
      lastError = err;
      if (attempt < retries) await sleep(baseDelayMs * 2 ** attempt);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new FetchError(`GET ${url} failed`);
}
