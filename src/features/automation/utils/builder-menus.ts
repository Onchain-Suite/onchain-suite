import type { ReactNode } from "react";

import { isJsonObject } from "@/lib/utils";

import type {
  StepMenuGroup,
  StepMenuItem,
} from "@/automation/components/flow-automation/flow-canvas/step-menu";
import { COMMON_STEP_TYPES } from "@/automation/constants/builder";
import {
  type CatalogEntry,
  COSMOS_SOVREN_TRIGGER_TYPES,
  ON_CHAIN_TRIGGER_TYPES,
  solanaVerdict,
  type SvmSupport,
} from "@/automation/utils/builder-catalog";
import { asString, pickArray } from "@/automation/utils/coerce";

/** What a trigger menu / step menu needs from a catalog entry. */
export interface MenuCatalogItem extends CatalogEntry {
  icon: ReactNode;
}

export interface KindOption {
  value: string;
  label: string;
  hint: string;
}

/** The trigger / action catalogs as one fetch returns them, parsed. */
export interface CatalogTypes {
  triggers: CatalogEntry[];
  actions: CatalogEntry[];
}

/**
 * Parse a catalog endpoint's payload into entries, dropping malformed rows.
 * `svm` (whether the trigger can run on Solana, and the program id to watch) is
 * spread rather than set to undefined, so an older backend that sends no `svm`
 * produces an entry without the key instead of one that claims to know.
 */
export const parseCatalogEntries = (payload: unknown): CatalogEntry[] =>
  pickArray(payload)
    .map((entry) =>
      isJsonObject(entry)
        ? {
            type: asString(entry.type),
            label: asString(entry.label),
            description: asString(entry.description),
            ...(isJsonObject(entry.svm)
              ? { svm: entry.svm as unknown as SvmSupport }
              : {}),
          }
        : null
    )
    .filter((e): e is CatalogEntry => e !== null && e.type.length > 0);

/** Solana support per trigger type, straight from the backend catalog. */
export const buildSvmMap = (
  triggers: CatalogEntry[]
): Map<string, SvmSupport> => {
  const map = new Map<string, SvmSupport>();
  for (const t of triggers) {
    if (t.svm) map.set(t.type, t.svm);
  }
  return map;
};

/*
 * The "Add a trigger" picker, grouped like the old palette. A preset with no
 * verified Solana program is greyed out once the flow is on Solana: adding it
 * would look fine and then refuse to bind at publish.
 */
export const buildTriggerGroups = (
  triggerCatalog: MenuCatalogItem[],
  svmByTriggerType: Map<string, SvmSupport>,
  flowChain: string | undefined
): StepMenuGroup[] => {
  const item = (t: MenuCatalogItem): StepMenuItem => {
    const verdict = ON_CHAIN_TRIGGER_TYPES.has(t.type)
      ? solanaVerdict(svmByTriggerType.get(t.type), flowChain)
      : null;
    return {
      id: t.type,
      label: t.label,
      hint: t.description,
      icon: t.icon,
      disabledReason:
        verdict && !verdict.supported ? verdict.reason : undefined,
    };
  };
  const onchain = triggerCatalog.filter((t) =>
    ON_CHAIN_TRIGGER_TYPES.has(t.type)
  );
  const sovren = triggerCatalog.filter((t) =>
    COSMOS_SOVREN_TRIGGER_TYPES.has(t.type)
  );
  const offchain = triggerCatalog.filter(
    (t) =>
      !ON_CHAIN_TRIGGER_TYPES.has(t.type) &&
      !COSMOS_SOVREN_TRIGGER_TYPES.has(t.type)
  );
  return [
    { label: "On-chain", items: onchain.map(item) },
    { label: "Off-chain", items: offchain.map(item) },
    { label: "Cosmos / Sovren", items: sovren.map(item) },
  ].filter((g) => g.items.length > 0);
};

/* The "+" picker: the steps people reach for first, then the rest. */
export const buildStepGroups = (
  actionCatalog: MenuCatalogItem[]
): StepMenuGroup[] => {
  const item = (a: MenuCatalogItem): StepMenuItem => ({
    id: a.type,
    label: a.label,
    hint: a.description,
    icon: a.icon,
  });
  const common = actionCatalog.filter((a) => COMMON_STEP_TYPES.has(a.type));
  const more = actionCatalog.filter((a) => !COMMON_STEP_TYPES.has(a.type));
  return [
    { label: "Most used", items: common.map(item) },
    { label: "More", items: more.map(item) },
  ].filter((g) => g.items.length > 0);
};

/* "What starts it": every trigger, so the panel can swap one for another. */
export const buildTriggerKindOptions = (
  groups: StepMenuGroup[]
): KindOption[] =>
  groups.flatMap((g) =>
    g.items.map((t) => ({ value: t.id, label: t.label, hint: g.label }))
  );
