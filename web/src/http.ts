// Browser replacement for src/http.ts. The build swaps this in for the Node
// version, so src/api.ts runs unchanged in the browser. Same retry and
// concurrency behaviour; no User-Agent header (browsers refuse to set it, and a
// custom header would force a CORS preflight).

const TJEK_ORIGIN = "https://api.etilbudsavis.dk";
const FETCH_TIMEOUT_MS = 10000;
const MAX_RETRIES = 3;
const RETRY_BASE_MS = 500;
const CACHE_TTL_MS = 20 * 60 * 1000;

export const MAX_CONCURRENT = 4;

/** Path on our own site that relays to the Tjek API (see vercel.json). */
const SAME_ORIGIN_PROXY = "/tjek";

let userBase = "";
/** The base that last worked, tried first next time. */
let winner: string | null = null;
const cache = new Map<string, { at: number; body: unknown }>();

/**
 * Where to send requests, in order. A base set in Settings is used alone.
 * Otherwise, on a hosted page, our own /tjek relay first (no cross-site call
 * at all on Vercel), then the API directly; from a local file, direct only.
 */
function candidates(): string[] {
  if (userBase) return [userBase];
  const list: string[] = [];
  if (typeof location !== "undefined" && /^https?:$/.test(location.protocol)) {
    list.push(location.origin + SAME_ORIGIN_PROXY);
  }
  list.push(TJEK_ORIGIN);
  return winner && list.includes(winner) ? [winner, ...list.filter((b) => b !== winner)] : list;
}

/** Point requests at a proxy instead of the Tjek API. Empty string resets. */
export function setApiBase(base: string): void {
  userBase = (base || "").trim().replace(/\/+$/, "");
  winner = null;
  cache.clear();
}

/** The base in use, for display. */
export function activeApiBase(): string {
  return winner ?? candidates()[0];
}

export function clearHttpCache(): void {
  cache.clear();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class NonRetryableError extends Error {}

function timeoutSignal(ms: number): AbortSignal | undefined {
  const anyTimeout = (AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal }).timeout;
  if (anyTimeout) return anyTimeout(ms);
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

async function attempt<T>(url: string): Promise<{ ok: true; body: T } | { ok: false; err: Error }> {
  const res = await fetch(url, { signal: timeoutSignal(FETCH_TIMEOUT_MS) });
  if (res.status === 429 || res.status >= 500) {
    return { ok: false, err: new Error(`Deal service returned ${res.status}`) };
  }
  if (!res.ok) throw new NonRetryableError(`Deal service request failed (${res.status})`);
  return { ok: true, body: (await res.json()) as T };
}

export async function fetchJson<T>(url: string): Promise<T> {
  if (!url.startsWith(TJEK_ORIGIN)) return fetchFrom<T>(url);
  const path = url.slice(TJEK_ORIGIN.length);
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.body as T;

  let lastErr: unknown = null;
  for (const base of candidates()) {
    try {
      const body = await fetchFrom<T>(base + path, base !== TJEK_ORIGIN && base !== userBase);
      winner = base;
      cache.set(path, { at: Date.now(), body });
      return body;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Deal service request failed");
}

/** One base, with retries. `probe` gives up at once when the relay isn't there. */
async function fetchFrom<T>(target: string, probe = false): Promise<T> {
  let last: Error | null = null;
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const r = await attempt<T>(target);
      if (r.ok) return r.body;
      last = r.err;
    } catch (err) {
      if (err instanceof NonRetryableError || probe) throw err;
      // A TypeError from fetch is a network or CORS failure: say so plainly.
      last =
        err instanceof TypeError
          ? new Error("Could not reach the deal service (network or browser block)")
          : err instanceof Error
            ? err
            : new Error(String(err));
    }
    if (probe) break;
    if (i < MAX_RETRIES - 1) await sleep(RETRY_BASE_MS * 2 ** i);
  }
  throw last ?? new Error("Deal service request failed");
}

export async function withConcurrencyLimit<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < tasks.length) {
      const idx = next++;
      try {
        results[idx] = await tasks[idx]();
      } catch (err) {
        failed = true;
        throw err;
      }
    }
  };
  const n = Math.min(Math.max(1, limit), tasks.length);
  await Promise.all(Array.from({ length: n }, worker));
  return results;
}
