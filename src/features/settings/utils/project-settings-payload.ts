import { pickString, toStringArray } from "./project-settings-normalize";
import { readFeeBps, sanitizeRevenueEvents } from "./project-value";
import type {
  ProjectSettingsAddressRow,
  ProjectSettingsFormData,
} from "@/settings/types/project-settings";

const sanitizeRows = (
  rows: ProjectSettingsAddressRow[],
  options?: { requireChain?: boolean }
) => {
  return (
    rows
      .map((row) => ({
        chain: pickString(row.chain),
        address: pickString(row.address),
        label: pickString(row.label),
        icon: pickString(row.icon),
        feeBps: readFeeBps(row.feeBps),
      }))
      .filter((row) => {
        if (row.address.length === 0) return false;
        if (options?.requireChain && row.chain.length === 0) return false;
        return true;
      })
      // Every field the backend stores goes back out: `contractAddresses` is
      // replaced wholesale on PUT, so a field dropped here is deleted there.
      // That is how saving the project name used to wipe fee rates and icons.
      .map((row) => ({
        ...(row.chain ? { chain: row.chain } : {}),
        address: row.address,
        ...(row.label ? { label: row.label } : {}),
        ...(row.icon ? { icon: row.icon } : {}),
        ...(row.feeBps !== undefined ? { feeBps: row.feeBps } : {}),
      }))
  );
};

// Only the fields the backend's project-settings schema accepts. `treasuryWallets`
// and `teamWallets` were removed server-side, and empty optional scalars (e.g.
// "" billingEmail / phone) fail validation - so omit anything empty and always
// send the arrays (so the user can clear them).
export const toSavePayload = (values: ProjectSettingsFormData) => {
  const payload: Record<string, unknown> = {
    primaryChains: toStringArray(values.primaryChains),
    contractAddresses: sanitizeRows(values.contractAddresses, {
      requireChain: true,
    }),
  };
  // The array replaces the stored list, so only send it when this form
  // actually holds one; `undefined` leaves the stored list alone.
  if (Array.isArray(values.revenueEvents)) {
    payload.revenueEvents = sanitizeRevenueEvents(values.revenueEvents);
  }
  const optional: Array<[string, string]> = [
    ["projectName", pickString(values.name)],
    ["billingEmail", pickString(values.email)],
    ["tokenTicker", pickString(values.tokenTicker)],
    ["phone", pickString(values.phone)],
    ["taxId", pickString(values.taxId)],
    ["timezone", pickString(values.timezone)],
    ["address", pickString(values.address)],
  ];
  for (const [key, value] of optional) {
    if (value.length > 0) payload[key] = value;
  }
  return payload;
};
