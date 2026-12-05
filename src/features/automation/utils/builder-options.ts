import { isJsonObject } from "@/lib/utils";

import type {
  BuilderProjectContract,
  OnchainCatalogDefinition,
  OnchainCatalogResponse,
} from "@/automation/automation.service";
import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";
import { CHAIN_OPTIONS } from "@/automation/constants/builder";
import {
  emailTemplates as fallbackEmailTemplates,
  eventTypes,
} from "@/automation/data";
import type { EmailTemplateOption } from "@/automation/types";
import { asString, pickText } from "@/automation/utils/coerce";
import {
  type AutomationContractOption,
  resolveContractCatalog,
} from "@/automation/utils/contracts";
import type { ProjectSettingsAddressRow } from "@/settings";

/**
 * Keep a node's currently-stored value selectable even when it isn't in the
 * fetched catalog yet (list still loading, or a value typed before pickers
 * existed), so switching to a picker never silently drops the saved selection.
 */
export const ensureOption = (
  options: PropertySelectOption[],
  value: string,
  label?: string
): PropertySelectOption[] =>
  value && !options.some((o) => o.value === value)
    ? [{ value, label: label ?? value }, ...options]
    : options;

type OnchainChain = NonNullable<OnchainCatalogResponse["chains"]>[number];

/**
 * Chain picker options - dynamic from the backend catalog (every supported
 * network), falling back to the static list while the catalog loads. Mainnets
 * list first; testnets follow, tagged so a test deployment on Sepolia/Amoy is
 * reachable (teams trigger off testnets before going to mainnet).
 */
export const buildChainOptions = (
  catalog: Pick<OnchainCatalogResponse, "chains"> | undefined
): PropertySelectOption[] => {
  const chains: OnchainChain[] = catalog?.chains ?? [];
  if (chains.length === 0) return CHAIN_OPTIONS;
  const mainnets = chains.filter((c) => !c.testnet);
  const testnets = chains.filter((c) => c.testnet);
  return [
    { value: "all", label: "All chains" },
    ...mainnets.map((c) => ({ value: c.slug, label: c.label })),
    ...testnets.map((c) => ({
      value: c.slug,
      label: c.label,
      hint: "testnet",
    })),
  ];
};

/**
 * The trigger contract picker's list: the backend's indexed project contracts
 * first; project settings then the static list are fallbacks only.
 */
export const buildContractCatalog = (
  backendContracts: BuilderProjectContract[],
  savedContracts: ProjectSettingsAddressRow[] | undefined,
  fallbackContracts: AutomationContractOption[]
): AutomationContractOption[] => {
  if (backendContracts.length > 0) {
    return backendContracts
      .filter(
        (contract) =>
          typeof contract.address === "string" &&
          contract.address.trim().length > 0
      )
      .map((contract) => {
        const chain = contract.chain?.trim() ?? "";
        const name = contract.label?.trim() ?? "";
        return {
          address: contract.address,
          chain: chain.length > 0 ? chain : "Unknown",
          name: name.length > 0 ? name : contract.address,
        };
      });
  }
  return resolveContractCatalog(savedContracts, fallbackContracts);
};

/**
 * The event picker: the on-chain catalog's definitions, the static list when
 * the catalog is empty, then the Custom Events API names (30-day distinct) -
 * the app_event trigger's matching key is the plain event name.
 */
export const buildEventOptions = (
  definitions: OnchainCatalogDefinition[],
  appEventNames: string[]
): PropertySelectOption[] => {
  const seen = new Set<string>();
  const options: PropertySelectOption[] = [];
  for (const def of definitions) {
    const value = def.eventName ?? def.label;
    if (!value || seen.has(value)) continue;
    seen.add(value);
    options.push({ value, label: def.label ?? value });
  }
  if (options.length === 0) {
    for (const e of eventTypes) {
      seen.add(e);
      options.push({ value: e, label: e });
    }
  }
  for (const name of appEventNames) {
    if (seen.has(name)) continue;
    seen.add(name);
    options.push({ value: name, label: `${name} · app event` });
  }
  return options;
};

/**
 * Selecting a catalog event persists its runtime match identifiers on the
 * node (goldrushEventId, eventStandard, topic0, programId, instructionName
 * drive efficient runtime matching). These are internal wire keys, never
 * surfaced in the UI.
 */
export const buildEventDefinitionMap = (
  definitions: OnchainCatalogDefinition[]
): Map<string, OnchainCatalogDefinition> => {
  const map = new Map<string, OnchainCatalogDefinition>();
  for (const def of definitions) {
    const value = def.eventName ?? def.label;
    if (value && !map.has(value)) map.set(value, def);
  }
  return map;
};

const fallbackTemplateOptions = (): EmailTemplateOption[] =>
  fallbackEmailTemplates.map((template) => ({
    ...template,
    source: undefined,
  }));

/** Fetched email templates, normalized; the library fallback when none parse. */
export const normalizeEmailTemplates = (
  fetched: unknown[]
): EmailTemplateOption[] => {
  if (fetched.length === 0) return fallbackTemplateOptions();

  const normalized = fetched
    .map((template) => {
      if (!isJsonObject(template)) return null;
      const record = template as Record<string, unknown>;
      const id = pickText(record.id, record.templateId, record.slug);
      const name = pickText(record.name, record.title, record.subject);
      if (id.length === 0 || name.length === 0) return null;
      const description = pickText(
        record.previewText,
        record.description,
        record.summary
      );
      return {
        id,
        name,
        subject: pickText(record.subject, name),
        category: pickText(record.category, record.folder, "Template"),
        previewText: description,
        body: pickText(record.body, record.html),
        source: pickText(record.source, record.provider),
      };
    })
    .filter((template): template is Required<EmailTemplateOption> =>
      Boolean(template)
    );

  return normalized.length > 0 ? normalized : fallbackTemplateOptions();
};

export interface SenderIdentityOption {
  email: string;
  isDefault?: boolean;
}

/**
 * The Send Email "Sender" picker. A pre-existing free-text override (e.g. from
 * an applied template) stays a selectable option instead of being dropped.
 */
export const buildSenderOptions = (
  verified: SenderIdentityOption[],
  current: string
): PropertySelectOption[] => {
  const options: PropertySelectOption[] = [
    {
      value: "",
      label: "Organization default",
      hint: "resolved at send time",
    },
    ...verified.map((identity) => ({
      value: identity.email,
      label: identity.email,
      ...(identity.isDefault ? { hint: "Default" } : {}),
    })),
  ];
  if (
    current.length > 0 &&
    !verified.some((identity) => identity.email === current)
  ) {
    options.push({ value: current, label: current, hint: "custom" });
  }
  return options;
};

export interface NamedRecord {
  id: string;
  name: string;
}

/** Campaign picker rows: `id` as value, name (or id) as label, status as hint. */
export const buildCampaignOptions = (
  campaigns: (NamedRecord & { status?: string })[]
): PropertySelectOption[] =>
  campaigns.map((c) => ({
    value: c.id,
    label: c.name || c.id,
    hint: c.status,
  }));

/** Segment (list) picker rows, with the contact count as the hint. */
export const buildSegmentOptions = (
  segments: (NamedRecord & { count?: unknown })[]
): PropertySelectOption[] =>
  segments.map((s) => ({
    value: s.id,
    label: s.name || s.id,
    hint:
      typeof s.count === "number"
        ? `${s.count.toLocaleString()} contacts`
        : undefined,
  }));

/** Capture-form picker rows. */
export const buildFormOptions = (
  forms: NamedRecord[]
): PropertySelectOption[] =>
  forms.map((f) => ({ value: f.id, label: f.name || f.id }));

/** Tag picker rows: tags are keyed by name. */
export const buildTagOptions = (
  tags: ({ name?: unknown } | null | undefined)[]
): PropertySelectOption[] =>
  tags
    .map((t) => asString(t?.name))
    .filter(Boolean)
    .map((name) => ({ value: name, label: name }));
