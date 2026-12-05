import {
  RECENTS_KEY,
  TEMPLATES_RECENTS_EVENT,
} from "@/campaigns/constants/template-selector";
import type { TemplateRecents } from "@/campaigns/types/template-selector";

/** Parses the stored recents blob, dropping anything malformed. */
export function parseRecents(raw: string | null): TemplateRecents {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: TemplateRecents = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (k.trim().length === 0) continue;
      if (typeof v !== "number" || !Number.isFinite(v)) continue;
      out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function readRecents(): TemplateRecents {
  if (typeof window === "undefined") return {};
  return parseRecents(window.localStorage.getItem(RECENTS_KEY));
}

export function writeRecents(recents: TemplateRecents): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(RECENTS_KEY, JSON.stringify(recents));
  window.dispatchEvent(new Event(TEMPLATES_RECENTS_EVENT));
}
