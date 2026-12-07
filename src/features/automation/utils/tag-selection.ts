import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";

/** The tags with `next` added, or the same list when `next` is blank or already there. */
export const addTag = (tags: string[], next: string): string[] =>
  next && !tags.includes(next) ? [...tags, next] : tags;

/** The tags without `tag`. */
export const removeTag = (tags: string[], tag: string): string[] =>
  tags.filter((t) => t !== tag);

/** The picker options that are not already chosen. */
export const unchosenOptions = (
  options: PropertySelectOption[],
  tags: string[]
): PropertySelectOption[] => options.filter((o) => !tags.includes(o.value));

/** The name to create from what was typed, or `null` when blank or already creating. */
export const nameToCreate = (
  typed: string,
  pending: boolean
): string | null => {
  const trimmed = typed.trim();
  return !trimmed || pending ? null : trimmed;
};
