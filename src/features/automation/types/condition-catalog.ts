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
}
