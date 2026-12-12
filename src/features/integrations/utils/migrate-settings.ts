import type {
  MigrateDiscovery,
  MigrateFieldMapping,
  MigrateSettings,
  MigrateSourceField,
} from "../contracts";

/* The setup wizard's settings logic. Pure: no React, no network. */

export interface FieldTargetOption {
  value: string;
  label: string;
}

/**
 * Where a source field can land: the CSV importer's keys
 * (audience/utils/import-export/csv-columns.ts), plus phone and ens. A custom
 * field is `custom:<key>`.
 */
export const FIELD_TARGETS: readonly FieldTargetOption[] = [
  { value: "email", label: "Email" },
  { value: "wallet", label: "Wallet" },
  { value: "name", label: "Name" },
  { value: "chain", label: "Chain" },
  { value: "status", label: "Status" },
  { value: "tags", label: "Tags" },
  { value: "phone", label: "Phone" },
  { value: "ens", label: "ENS" },
  { value: "x", label: "X" },
  { value: "telegram", label: "Telegram" },
  { value: "discord", label: "Discord" },
  { value: "farcaster", label: "Farcaster" },
];

const STANDARD = new Set(FIELD_TARGETS.map((t) => t.value));

/** Targets that may take more than one source field. */
const MULTI = new Set(["tags"]);

export const CUSTOM_PREFIX = "custom:";

/** `custom:<key>`, the key as the backend accepts it: a letter, then
 *  letters, digits or underscores, 64 at most. */
const CUSTOM_TARGET = /^custom:[A-Za-z][A-Za-z0-9_]{0,63}$/;

export const isCustomTarget = (t: string | null): t is string =>
  t !== null && CUSTOM_TARGET.test(t);

/** A target this app knows: a standard key or a well-formed custom one. */
export const isKnownTarget = (t: string | null): t is string =>
  t !== null && (STANDARD.has(t) || isCustomTarget(t));

/** A new custom field's key from a source label: "Plan Tier" -> custom:plan_tier. */
export function customTargetFor(label: string): string {
  const slug = label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  if (!slug) return `${CUSTOM_PREFIX}field`;
  return `${CUSTOM_PREFIX}${/^[a-z]/.test(slug) ? slug : `f_${slug}`}`;
}

/** A target's display label. */
export function targetLabel(t: string): string {
  const std = FIELD_TARGETS.find((x) => x.value === t);
  if (std) return std.label;
  return isCustomTarget(t) ? t.slice(CUSTOM_PREFIX.length) : t;
}

/** The mapping a field starts with: its suggested target when we know it. */
export function defaultMapping(field: MigrateSourceField): MigrateFieldMapping {
  const target = isKnownTarget(field.suggestedTarget)
    ? field.suggestedTarget
    : null;
  return { source: field.key, target, createField: isCustomTarget(target) };
}

/**
 * Settings for a source with nothing saved, as the backend's own defaults
 * (2026-12-12): everything, mapped from the suggestions, matched contacts
 * updated, tagged `from-<connector>`, consent kept, run once.
 */
export function defaultSettings(
  connector: string,
  discovery: MigrateDiscovery
): MigrateSettings {
  return {
    selection: { mode: "all", collectionIds: [] },
    includeUnsubscribed: false,
    activeSinceDays: null,
    fieldMap: discovery.fields.map(defaultMapping),
    duplicates: "update",
    sourceTag: `from-${connector}`,
    consent: "keep",
    schedule: "once",
  };
}

/**
 * Saved settings laid over the defaults, against what the source holds now:
 * a collection or field that is gone is dropped, a new field gets its default
 * mapping, and a choice the source cannot honour is reset.
 */
export function mergeSettings(
  connector: string,
  discovery: MigrateDiscovery,
  saved: MigrateSettings | null
): MigrateSettings {
  const base = defaultSettings(connector, discovery);
  if (!saved) return base;
  const ids = new Set(discovery.collections.map((c) => c.id));
  const savedMap = new Map(saved.fieldMap.map((m) => [m.source, m]));
  const { supports } = discovery;
  return {
    selection: {
      mode: saved.selection.mode,
      collectionIds: saved.selection.collectionIds.filter((id) => ids.has(id)),
    },
    includeUnsubscribed: supports.unsubscribed && saved.includeUnsubscribed,
    activeSinceDays: supports.activeSince ? saved.activeSinceDays : null,
    fieldMap: discovery.fields.map((f) => {
      const m = savedMap.get(f.key);
      if (!m) return defaultMapping(f);
      const target = isKnownTarget(m.target) ? m.target : null;
      return {
        source: f.key,
        target,
        createField: isCustomTarget(target) && m.createField,
      };
    }),
    duplicates: saved.duplicates,
    sourceTag: saved.sourceTag,
    consent: saved.consent,
    schedule: supports.schedule ? saved.schedule : "once",
  };
}

/** The body to PUT: trimmed tag, no stale ids when everything is chosen. */
export function toSettingsPayload(s: MigrateSettings): MigrateSettings {
  const tag = s.sourceTag?.trim() ?? "";
  return {
    ...s,
    selection:
      s.selection.mode === "all"
        ? { mode: "all", collectionIds: [] }
        : { mode: "some", collectionIds: [...s.selection.collectionIds] },
    sourceTag: tag ? tag : null,
    fieldMap: s.fieldMap.map((m) => ({
      ...m,
      createField: isCustomTarget(m.target) && m.createField,
    })),
  };
}

export type SetupStep = "choose" | "map" | "rules" | "schedule";

export const SETUP_STEPS: readonly { id: SetupStep; label: string }[] = [
  { id: "choose", label: "Choose" },
  { id: "map", label: "Map fields" },
  { id: "rules", label: "Rules" },
  { id: "schedule", label: "Schedule" },
];

/** Why a step cannot be left yet, or null when it can. */
export function stepError(
  step: SetupStep,
  s: MigrateSettings,
  /** False for a source whose runs ignore the field map: nothing to check. */
  mapApplies = true
): string | null {
  if (step === "choose") {
    return s.selection.mode === "some" && s.selection.collectionIds.length === 0
      ? "Pick at least one, or choose Everything."
      : null;
  }
  if (step === "map") {
    if (!mapApplies) return null;
    const targets = s.fieldMap
      .map((m) => m.target)
      .filter((t): t is string => t !== null);
    if (!targets.includes("email") && !targets.includes("wallet")) {
      return "Map a field to Email or Wallet so each contact can be matched.";
    }
    const seen = new Set<string>();
    for (const t of targets) {
      if (MULTI.has(t)) continue;
      if (seen.has(t)) return `Only one field can go to ${targetLabel(t)}.`;
      seen.add(t);
    }
    return null;
  }
  if (step === "rules") {
    const tag = s.sourceTag?.trim() ?? "";
    return tag.length > 64 ? "Keep the tag under 64 characters." : null;
  }
  return null;
}
