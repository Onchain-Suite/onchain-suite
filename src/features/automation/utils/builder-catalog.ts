/**
 * Automation builder trigger/action catalog: the pure data + helpers that turn
 * the backend catalog (`GET /automations/builder/{triggers,actions}`) plus our
 * curated copy into the palette the builder renders.
 *
 * Extracted from `create-automations.tsx` (CLAUDE.md 15.5) - no React, no
 * network, so it is unit-testable on its own. JSX-bound pieces (icon maps,
 * `LibraryIcon`, `RECIPE_ICONS`) stay in the component.
 */

import type { SvmSupport } from "@/automation/utils/builder-catalog-svm";

export {
  CLIENT_TRIGGER_TYPES,
  CURATED_ACTION_COPY,
  CURATED_TRIGGER_COPY,
  FIXED_ACTIONS,
  FIXED_TRIGGERS,
} from "@/automation/utils/builder-catalog-copy";
export type { SvmSupport } from "@/automation/utils/builder-catalog-svm";
export {
  isSolanaChain,
  solanaVerdict,
} from "@/automation/utils/builder-catalog-svm";
export {
  COSMOS_SOVREN_TRIGGER_TYPES,
  GENERIC_ONCHAIN_TRIGGER_TYPES,
  nodeIsTrigger,
  NON_ONCHAIN_TRIGGER_TYPES,
  ON_CHAIN_TRIGGER_TYPES,
  TRIGGER_NODE_TYPES,
  TRIGGER_TO_GOAL_EVENT,
} from "@/automation/utils/builder-catalog-triggers";

/** One entry from a builder catalog endpoint (`GET /automations/builder/triggers`
 *  or `.../actions`). `label`/`description` are the backend's own, used when we
 *  have no curated copy for that type. */
export type CatalogEntry = {
  type: string;
  label: string;
  description: string;
  /** Present for on-chain presets; see {@link SvmSupport}. */
  svm?: SvmSupport;
};

/** "health_threshold" -> "Health threshold". Last-resort label when neither the
 *  backend nor the curated copy names a type. */
export const humanizeNodeType = (type: string) =>
  type
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Build the palette from the LIVE backend catalog - the authority on what can
 * actually publish - so every backend trigger/action is offered and nothing the
 * backend doesn't support is. Curated copy supplies polished wording where we
 * have it; otherwise the backend's own label/description (then a humanized type)
 * is used. When the fetch fails, `live` is empty and we render the curated
 * fallback filtered to the known-supported types, so the sidebar is never empty.
 */
export const buildCatalog = (
  live: CatalogEntry[],
  curated: Map<string, CatalogEntry>,
  fallback: CatalogEntry[],
  supportedTypes: Set<string>
): CatalogEntry[] => {
  // First non-empty string: curated copy wins, then the backend's own, then a
  // humanized type. `??` won't do here - the backend often sends `""`, which
  // must fall through, not win.
  const pick = (...vals: string[]) =>
    vals.find((v) => v.trim().length > 0) ?? "";
  if (live.length > 0) {
    return live.map((entry) => {
      const c = curated.get(entry.type);
      return {
        type: entry.type,
        label: pick(c?.label ?? "", entry.label, humanizeNodeType(entry.type)),
        description: pick(c?.description ?? "", entry.description),
      };
    });
  }
  return fallback.filter((entry) => supportedTypes.has(entry.type));
};
