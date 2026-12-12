import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";
import { asString } from "@/automation/utils/coerce";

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
