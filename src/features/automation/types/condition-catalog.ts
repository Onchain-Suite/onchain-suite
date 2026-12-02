import type { ContactFieldDefinition } from "@/features/automation/contracts/contact-fields";

/** The choices a condition editor offers. Built by `useConditionCatalog`. */
export interface ConditionCatalog {
  /** Event names for the event picker, with a readable label. */
  events: { value: string; label: string; hint?: string }[];
  /**
   * Defined contact fields, or null when this backend cannot list them
   * (`GET /contact-fields` 404). Null hides field conditions entirely.
   */
  fields: ContactFieldDefinition[] | null;
  /**
   * True once `GET /contact-fields` has answered: the backend is v2.5 or
   * later, and reads contact conditions in goals, exit rules and branches.
   * False on an older backend (404) and while that is not yet known, so the
   * builder keeps writing the shapes an older runtime reads.
   */
  supportsConditions: boolean;
}
