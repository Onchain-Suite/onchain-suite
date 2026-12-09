/**
 * Formatting for the developer boards: figures that may be unknown, URLs
 * split for two-line labels, and JSON bodies indented for reading.
 */

/** "98%", "99.5%"; null (nothing attempted) is unknown, never 0%. */
export function formatRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) return "No data";
  const pct = Math.min(100, Math.max(0, rate * 100));
  if (pct === 100 || pct === 0) return `${pct}%`;
  return `${pct >= 99 ? pct.toFixed(1) : Math.round(pct)}%`;
}

/** "182 ms", "1.4 s"; null is unknown. */
export function formatLatency(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return "No data";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

/** The host and the rest of an endpoint URL, for a two-line label. */
export interface UrlParts {
  host: string;
  path: string;
}

export function splitUrl(url: string): UrlParts {
  try {
    const u = new URL(url);
    const path = `${u.pathname}${u.search}`;
    return { host: u.host, path: path === "/" ? "" : path };
  } catch {
    return { host: url, path: "" };
  }
}

/** A JSON body indented for reading; anything else as it came. */
export function prettyJson(text: string | null): string | null {
  if (text === null) return null;
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}
