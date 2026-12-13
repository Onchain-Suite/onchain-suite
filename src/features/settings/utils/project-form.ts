import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

/** What the project card's edit form holds. */
export interface ProjectFormValues {
  name: string;
  tokenTicker: string;
  email: string;
  address: string;
  primaryChains: string[];
}

export type ProjectTextField = Exclude<
  keyof ProjectFormValues,
  "primaryChains"
>;

export const EMPTY_PROJECT_FORM: ProjectFormValues = {
  name: "",
  tokenTicker: "",
  email: "",
  address: "",
  primaryChains: [],
};

/** Seed the form from saved settings; a missing field starts blank. */
export function projectFormFromSettings(
  settings: ProjectSettingsFormData
): ProjectFormValues {
  return {
    name: settings.name ?? "",
    tokenTicker: settings.tokenTicker ?? "",
    email: settings.email ?? "",
    address: settings.address ?? "",
    primaryChains: settings.primaryChains ?? [],
  };
}

/** The fields a save changes: text trimmed, chains as picked. */
export function projectFormToPatch(
  form: ProjectFormValues
): Pick<ProjectSettingsFormData, ProjectTextField | "primaryChains"> {
  return {
    name: form.name.trim(),
    tokenTicker: form.tokenTicker.trim(),
    email: form.email.trim(),
    address: form.address.trim(),
    primaryChains: form.primaryChains,
  };
}

/** Add the slug when absent, remove it when present. */
export function toggleSlug(slugs: string[], slug: string): string[] {
  return slugs.includes(slug)
    ? slugs.filter((s) => s !== slug)
    : [...slugs, slug];
}

/** The chain picker's button text. */
export function chainSelectionLabel(
  selected: string[],
  chainLabel: (slug: string) => string
): string {
  if (selected.length === 0) return "Select chains";
  if (selected.length === 1) return chainLabel(selected[0]);
  return `${selected.length} chains selected`;
}

/** The read-only view's values. A missing value is undefined (shown as "-"). */
export interface ProjectSummary {
  name: string | undefined;
  tokenTicker: string | undefined;
  primaryChains: string | undefined;
  email: string | undefined;
  address: string | undefined;
}

/** Blank text (null, undefined, empty or whitespace) is unknown, not "". */
const presentText = (value: string | null | undefined): string | undefined =>
  value && value.trim().length > 0 ? value : undefined;

/**
 * A missing or blank value reads as unknown (shown as "-"). The service
 * normalises missing text to "", which must not render as an empty cell.
 */
export function projectSummary(
  settings: ProjectSettingsFormData | undefined,
  chainLabel: (slug: string) => string
): ProjectSummary {
  const chains = settings?.primaryChains;
  return {
    name: presentText(settings?.name),
    tokenTicker: presentText(settings?.tokenTicker),
    primaryChains:
      chains && chains.length > 0
        ? chains.map((slug) => chainLabel(slug)).join(", ")
        : undefined,
    email: presentText(settings?.email),
    address: presentText(settings?.address),
  };
}
