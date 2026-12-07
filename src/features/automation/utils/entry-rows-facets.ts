/** Readers for `/stats/entry-facets` and the email-kind window panel. */
import { isJsonObject } from "@/lib/utils";

import type {
  EmailKind,
  EmailKindCounts,
  EntryFacets,
} from "@/automation/contracts";
import { formatWindowLabel } from "@/automation/utils/chart-window";
import { asString } from "@/automation/utils/coerce";
import { EMAIL_KINDS } from "@/automation/utils/entry-filters";
import { countOrNull } from "@/automation/utils/entry-rows-primitives";

export interface FacetsView {
  /** Per kind; null where the count is missing or malformed. */
  emailKinds: Record<EmailKind, number | null>;
  /** True only when every kind has a count (the panel can use them). */
  emailKindsComplete: boolean;
  events: EntryFacets["events"];
}

export const EMPTY_FACETS: FacetsView = {
  emailKinds: {
    company: null,
    personal: null,
    disposable: null,
    wallet_placeholder: null,
    invalid: null,
    unknown: null,
  },
  emailKindsComplete: false,
  events: [],
};

/**
 * `/stats/entry-facets`, field by field: one bad count leaves the others
 * usable, and an unnamed or uncounted event is dropped from the list.
 */
export const readEntryFacets = (payload: unknown): FacetsView => {
  if (!isJsonObject(payload)) return EMPTY_FACETS;
  const kindsRaw = isJsonObject(payload.emailKinds) ? payload.emailKinds : {};
  const emailKinds = { ...EMPTY_FACETS.emailKinds };
  for (const kind of EMAIL_KINDS)
    emailKinds[kind] = countOrNull(kindsRaw[kind]);
  const seen = new Set<string>();
  const events: EntryFacets["events"] = [];
  for (const raw of Array.isArray(payload.events) ? payload.events : []) {
    if (!isJsonObject(raw)) continue;
    const name = asString(raw.name).trim();
    const contacts = countOrNull(raw.contacts);
    if (!name || contacts === null || seen.has(name)) continue;
    seen.add(name);
    events.push({ name, contacts });
  }
  return {
    emailKinds,
    emailKindsComplete: EMAIL_KINDS.every((k) => emailKinds[k] !== null),
    events,
  };
};

/**
 * A facet count for a chip or option, or null when unknown (not zero): the
 * caller renders NoValue, matching EmailKindsPanel.
 */
export const formatFacetCount = (count: number | null): string | null =>
  count === null ? null : count.toLocaleString();

const ALL_TIME_SCOPE =
  "Distinct contacts ever enrolled, each counted once (can be fewer than Entries)";

export interface WindowEmailKindsParams {
  from: string | null;
  to: string | null;
}

export interface WindowEmailKindsResult {
  kinds: EmailKindCounts | null;
  scope: string;
}

/**
 * What the "Contacts by email type" panel shows. With a date window and a
 * full set of facet counts, the contacts enrolled in that window; otherwise
 * the all-time counts, and with a window the scope line says the window
 * could not be applied rather than passing all-time figures off as windowed.
 */
export const windowEmailKinds = (
  window: WindowEmailKindsParams,
  facets: FacetsView,
  allTime: EmailKindCounts | null
): WindowEmailKindsResult => {
  const label = formatWindowLabel(window);
  if (!label) return { kinds: allTime, scope: ALL_TIME_SCOPE };
  if (!facets.emailKindsComplete) {
    return {
      kinds: allTime,
      scope: `All time: email types can't be narrowed to ${label} yet`,
    };
  }
  const counts = {} as Record<EmailKind, number>;
  let total = 0;
  for (const kind of EMAIL_KINDS) {
    counts[kind] = facets.emailKinds[kind] ?? 0;
    total += counts[kind];
  }
  return {
    kinds: { ...counts, total },
    scope: `Distinct contacts enrolled ${label}, each counted once`,
  };
};
