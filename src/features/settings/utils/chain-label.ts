import type { SupportedChain } from "@/settings/types/project-settings";

/**
 * A slug to display-label lookup over the supported chains. An unknown slug
 * reads as itself (so a chain the list no longer carries is still legible) and
 * a missing or empty slug as an empty string.
 */
export function chainLabelLookup(
  chains: ReadonlyArray<Pick<SupportedChain, "slug" | "label">>
): (slug?: string) => string {
  const labels = new Map(chains.map((chain) => [chain.slug, chain.label]));
  return (slug) => (slug ? (labels.get(slug) ?? slug) : "");
}
