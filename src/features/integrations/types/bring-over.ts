import type { MigrateCollectionKind } from "../contracts/migrate-setup";

/**
 * The "Migrate from <tool>" picker on a migration's connect screen: what to
 * bring across, as choices the Migrate settings can actually carry. UI types;
 * the wire shape they turn into is `MigrateSettings` (../contracts).
 */

/** Which part of the settings a choice sets. */
export type BringOverTarget =
  /** Everyone chosen, with their subscribe status: always on. */
  | { kind: "contacts" }
  /** Where people come from: discovered collections of these kinds, or with
   *  these exact ids (Zoho's `module:Contacts`). Sets `selection`. */
  | { kind: "collections"; kinds?: MigrateCollectionKind[]; ids?: string[] }
  /** Sets `includeUnsubscribed`: they arrive suppressed, never mailed. */
  | { kind: "unsubscribed" }
  /** Custom fields in the field map; off skips every `custom:` target. */
  | { kind: "fields" };

export interface BringOverOption {
  id: string;
  label: string;
  /** One line under the label in the list. */
  hint: string;
  target: BringOverTarget;
}

/** Something the tool holds that no importer reads yet: a disabled row. */
export interface BringOverSoon {
  id: string;
  label: string;
}

export interface BringOverSpec {
  options: readonly BringOverOption[];
  soon: readonly BringOverSoon[];
}
