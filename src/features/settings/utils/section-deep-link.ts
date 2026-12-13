import {
  MOVED_SENDER_VERIFICATION,
  SCROLLABLE_SECTIONS,
} from "../constants/account-sections";

export type SectionAction =
  { type: "redirect-to-email-channel" } | { type: "scroll"; id: string };

/** What a `?section=` value asks for; null for none or an unknown section. */
export function resolveSectionAction(
  section: string | null
): SectionAction | null {
  if (section === MOVED_SENDER_VERIFICATION) {
    return { type: "redirect-to-email-channel" };
  }
  if (!section || !SCROLLABLE_SECTIONS.has(section)) return null;
  return { type: "scroll", id: section };
}
