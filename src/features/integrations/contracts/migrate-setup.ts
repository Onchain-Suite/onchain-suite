/**
 * Migrate setup: what a connected source holds, and the import settings saved
 * for it (`/organization/integrations/migrate/:connector/*`, 2026-12-12).
 * Types only. Every route takes the `x-org-id` header; a 404 from discover or
 * settings means this server has no setup for the connector yet, and the UI
 * falls back to the one-click migration.
 */

/** What kind of group a collection is in the source tool. */
export type MigrateCollectionKind =
  "audience" | "list" | "segment" | "tag" | "publication" | "stage" | "object";

export interface MigrateCollection {
  /** Vendor-prefixed and opaque (`list:<id>`, `segment:<id>`, `stage:<v>`,
   *  `object:people`, Mailchimp's `<audienceId>:<segmentId>`). Never parse
   *  it; send it back as it came. */
  id: string;
  name: string;
  kind: MigrateCollectionKind;
  /** Null when the source does not say how many it holds (Klaviyo never
   *  does, 2026-12-12): show no count, never 0. */
  count: number | null;
}

export type MigrateFieldType =
  | "string"
  | "number"
  | "boolean"
  | "date"
  | "email"
  | "phone"
  | "wallet"
  | "url";

export interface MigrateSourceField {
  /** The source tool's own field key. */
  key: string;
  label: string;
  type: MigrateFieldType;
  /** A field target key (see `MigrateFieldTarget`), or null for no guess. */
  suggestedTarget: string | null;
  /** One real value from the source, already decrypted for display. */
  sample: string | null;
}

/** Which optional choices this source can honour. */
export interface MigrateSupports {
  unsubscribed: boolean;
  activeSince: boolean;
  schedule: boolean;
}

/** `GET .../migrate/:connector/discover`. */
export interface MigrateDiscovery {
  /** The connected account as the source names it. */
  account: { label: string };
  collections: MigrateCollection[];
  fields: MigrateSourceField[];
  supports: MigrateSupports;
}

/**
 * A field target: the CSV importer's keys (email, name, wallet, chain, status,
 * tags, x, telegram, discord, farcaster), plus phone, ens, and `custom:<key>`
 * for a custom field.
 */
export type MigrateFieldTarget = string;

export interface MigrateFieldMapping {
  /** The source field key. */
  source: string;
  /** Null skips the field. */
  target: MigrateFieldTarget | null;
  /** Create the custom field when `target` is a `custom:` key that does not
   *  exist yet. */
  createField: boolean;
}

/** What to do when an incoming contact already exists here. */
export type MigrateDuplicates = "update" | "skip" | "fill_empty";

/** Keep the source's subscribe status, or hold new contacts as pending
 *  double opt-in. No confirmation email is sent yet (2026-12-12): pending
 *  contacts are simply not mailable. */
export type MigrateConsent = "keep" | "double_opt_in";

export type MigrateSchedule = "once" | "hourly" | "daily";

export interface MigrateSelection {
  mode: "all" | "some";
  /** Only read when `mode` is `some`. Collection ids, opaque. */
  collectionIds: string[];
}

/** The `PUT .../migrate/:connector/settings` body, and the `preview` body.
 *  Always sent with a full `fieldMap` (one entry per discovered field): with
 *  an empty map a run keeps the vendor mapper's own attributes while preview
 *  shows the suggested map, so the two would differ (2026-12-12). */
export interface MigrateSettings {
  selection: MigrateSelection;
  /** Imported as suppressed, never mailed. */
  includeUnsubscribed: boolean;
  /** Only contacts active in the last N days; null for everyone. */
  activeSinceDays: number | null;
  fieldMap: MigrateFieldMapping[];
  duplicates: MigrateDuplicates;
  /** Tag added to every imported contact; default `from-<connector>`;
   *  null means no tag. */
  sourceTag: string | null;
  consent: MigrateConsent;
  schedule: MigrateSchedule;
}

/** What `GET` and `PUT .../migrate/:connector/settings` answer
 *  (2026-12-12). */
export interface MigrateSettingsState extends MigrateSettings {
  /** False when nothing was saved yet and these are the backend defaults. */
  saved: boolean;
  /** ISO time of the last save; null when never saved, or saved before
   *  2026-12-12. */
  updatedAt: string | null;
}

export interface MigratePreviewRow {
  email: string | null;
  wallet: string | null;
  name: string | null;
  /** Names of the collections the contact is in. */
  collections: string[];
  /** Mapped values by target key. */
  fields: Record<string, string>;
}

/** `POST .../migrate/:connector/preview`. */
export interface MigratePreview {
  rows: MigratePreviewRow[];
  /** Null when the source cannot count without reading everything. */
  total: number | null;
}
