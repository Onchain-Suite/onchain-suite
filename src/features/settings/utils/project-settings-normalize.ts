import { isJsonObject } from "@/lib/utils";

import { normalizeRevenueEvents, readFeeBps } from "./project-value";
import type {
  ProjectSettingsAddressRow,
  ProjectSettingsFormData,
  SupportedChain,
} from "@/settings/types/project-settings";

const DEFAULT_PROJECT_SETTINGS: ProjectSettingsFormData = {
  name: "",
  email: "",
  phone: "",
  taxId: "",
  address: "",
  timezone: "UTC",
  tokenTicker: "",
  primaryChains: [],
  contractAddresses: [],
  treasuryWallets: [],
  teamWallets: [],
  revealContactEmails: true,
};

const unwrapData = (payload: unknown): unknown => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data ?? payload;
  }
  return payload;
};

export const pickString = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "";
};

export const toStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
    .filter((entry) => entry.length > 0);
};

const normalizeAddressRows = (
  value: unknown,
  options?: { requireChain?: boolean }
): ProjectSettingsAddressRow[] => {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry): ProjectSettingsAddressRow | null => {
      if (!isJsonObject(entry)) return null;
      const row = entry as Record<string, unknown>;
      const chain = pickString(row.chain, row.network);
      const address = pickString(
        row.address,
        row.contractAddress,
        row.walletAddress
      );
      const label = pickString(row.label, row.name);
      const icon = pickString(row.icon);
      const feeBps = readFeeBps(row.feeBps);
      if (address.length === 0) return null;
      if (options?.requireChain && chain.length === 0) return null;
      return {
        ...(chain ? { chain } : {}),
        address,
        ...(label ? { label } : {}),
        ...(icon ? { icon } : {}),
        ...(feeBps !== undefined ? { feeBps } : {}),
      } satisfies ProjectSettingsAddressRow;
    })
    .filter((row): row is ProjectSettingsAddressRow => Boolean(row));
};

export const normalizeSupportedChains = (
  payload: unknown
): SupportedChain[] => {
  const root = unwrapData(payload);
  const arr =
    isJsonObject(root) && Array.isArray(root.chains)
      ? root.chains
      : Array.isArray(root)
        ? root
        : [];
  return arr
    .map((entry): SupportedChain | null => {
      if (!isJsonObject(entry)) return null;
      const slug = pickString(entry.slug, entry.chain, entry.name);
      if (!slug) return null;
      return {
        slug,
        label: pickString(entry.label, entry.name) || slug,
        family: pickString(entry.family) || "evm",
        testnet: Boolean(entry.testnet),
        foundational:
          typeof entry.foundational === "boolean"
            ? entry.foundational
            : undefined,
        streaming:
          typeof entry.streaming === "boolean" ? entry.streaming : undefined,
        streamingChainName: pickString(entry.streamingChainName) || null,
        aliases: toStringArray(entry.aliases),
      };
    })
    .filter((c): c is SupportedChain => Boolean(c));
};

export const normalizeLegacyOrganization = (
  payload: unknown
): ProjectSettingsFormData => {
  const root = unwrapData(payload);
  const org = isJsonObject(root) ? root : {};
  const settings = isJsonObject(org.settings) ? org.settings : {};
  const metadata = isJsonObject(org.metadata) ? org.metadata : {};
  const projectMeta = isJsonObject(metadata.project)
    ? metadata.project
    : isJsonObject(metadata.protocol)
      ? metadata.protocol
      : {};

  return {
    name: pickString(org.name, projectMeta.projectName),
    email: pickString(settings.billingEmail),
    phone: pickString(settings.phone),
    taxId: pickString(settings.taxId),
    address: pickString(settings.address),
    timezone: pickString(settings.timezone) || "UTC",
    tokenTicker: pickString(projectMeta.tokenTicker),
    primaryChains: toStringArray(projectMeta.primaryChains),
    contractAddresses: normalizeAddressRows(
      projectMeta.contractAddresses ?? projectMeta.contracts,
      { requireChain: true }
    ),
    treasuryWallets: normalizeAddressRows(
      projectMeta.treasuryWallets ?? projectMeta.treasury
    ),
    teamWallets: normalizeAddressRows(
      projectMeta.teamWallets ?? projectMeta.deployerWallets
    ),
    // Shown by default; only an explicit `false` opts out.
    revealContactEmails: settings.revealContactEmails !== false,
  };
};

export const normalizeProjectSettings = (
  payload: unknown
): ProjectSettingsFormData => {
  const root = unwrapData(payload);
  if (!isJsonObject(root)) return { ...DEFAULT_PROJECT_SETTINGS };

  const contractAddresses = normalizeAddressRows(
    root.contractAddresses ?? root.contracts,
    { requireChain: true }
  );
  const treasuryWallets = normalizeAddressRows(
    root.treasuryWallets ?? root.treasury
  );
  const teamWallets = normalizeAddressRows(
    root.teamWallets ?? root.deployerWallets
  );

  return {
    name: pickString(root.projectName, root.name),
    email: pickString(root.billingEmail),
    phone: pickString(root.phone),
    taxId: pickString(root.taxId),
    address: pickString(root.address),
    timezone: pickString(root.timezone) || "UTC",
    tokenTicker: pickString(root.tokenTicker),
    primaryChains: toStringArray(root.primaryChains),
    contractAddresses,
    treasuryWallets,
    teamWallets,
    revenueEvents: normalizeRevenueEvents(root.revenueEvents),
    // Shown by default; only an explicit `false` opts out.
    revealContactEmails: root.revealContactEmails !== false,
  };
};
