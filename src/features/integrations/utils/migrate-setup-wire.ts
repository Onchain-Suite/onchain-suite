import { isJsonObject } from "@/lib/utils";

import type {
  MigrateCollection,
  MigrateCollectionKind,
  MigrateConsent,
  MigrateDiscovery,
  MigrateDuplicates,
  MigrateFieldMapping,
  MigrateFieldType,
  MigratePreview,
  MigratePreviewRow,
  MigrateSchedule,
  MigrateSettings,
  MigrateSourceField,
} from "../contracts";
import type { MigrateSettingsRead } from "../types/migrate-setup";

/* The migrate setup bodies as the wizard uses them. Pure: no network. Anything
 * malformed is dropped or read as its safe default, never guessed at. */

const KINDS: readonly MigrateCollectionKind[] = [
  "audience",
  "list",
  "segment",
  "tag",
  "publication",
  "stage",
  "object",
];
const FIELD_TYPES: readonly MigrateFieldType[] = [
  "string",
  "number",
  "boolean",
  "date",
  "email",
  "phone",
  "wallet",
  "url",
];
const DUPLICATES: readonly MigrateDuplicates[] = [
  "update",
  "skip",
  "fill_empty",
];
const CONSENTS: readonly MigrateConsent[] = ["keep", "double_opt_in"];
const SCHEDULES: readonly MigrateSchedule[] = ["once", "hourly", "daily"];

const oneOf = <T extends string>(
  list: readonly T[],
  v: unknown,
  fallback: T
): T => ((list as readonly unknown[]).includes(v) ? (v as T) : fallback);

const str = (v: unknown): string | null => (typeof v === "string" ? v : null);

const count = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function toCollection(raw: unknown): MigrateCollection | null {
  if (!isJsonObject(raw)) return null;
  const id = str(raw.id);
  if (!id) return null;
  return {
    id,
    name: str(raw.name) ?? id,
    kind: oneOf(KINDS, raw.kind, "list"),
    count: count(raw.count),
  };
}

function toField(raw: unknown): MigrateSourceField | null {
  if (!isJsonObject(raw)) return null;
  const key = str(raw.key);
  if (!key) return null;
  return {
    key,
    label: str(raw.label) ?? key,
    type: oneOf(FIELD_TYPES, raw.type, "string"),
    suggestedTarget: str(raw.suggestedTarget),
    sample: str(raw.sample),
  };
}

const present = <T>(x: T | null): x is T => x !== null;

export function toDiscovery(raw: unknown): MigrateDiscovery {
  const body = isJsonObject(raw) ? raw : {};
  const account = isJsonObject(body.account) ? body.account : {};
  const supports = isJsonObject(body.supports) ? body.supports : {};
  return {
    account: { label: str(account.label) ?? "" },
    collections: list(body.collections).map(toCollection).filter(present),
    fields: list(body.fields).map(toField).filter(present),
    supports: {
      unsubscribed: supports.unsubscribed === true,
      activeSince: supports.activeSince === true,
      schedule: supports.schedule === true,
    },
  };
}

function toMapping(raw: unknown): MigrateFieldMapping | null {
  if (!isJsonObject(raw)) return null;
  const source = str(raw.source);
  if (!source) return null;
  return {
    source,
    target: str(raw.target),
    createField: raw.createField === true,
  };
}

/** A settings state (`GET`/`PUT` settings). Null when it is not settings at
 *  all. `saved` is null when the server did not send it. */
export function toSettingsRead(raw: unknown): MigrateSettingsRead | null {
  const settings = toSettings(raw);
  if (!settings || !isJsonObject(raw)) return null;
  const updatedAt = str(raw.updatedAt);
  return {
    ...settings,
    saved: typeof raw.saved === "boolean" ? raw.saved : null,
    updatedAt:
      updatedAt && !Number.isNaN(Date.parse(updatedAt)) ? updatedAt : null,
  };
}

/** A settings body. Null when it is not settings at all. */
export function toSettings(raw: unknown): MigrateSettings | null {
  if (!isJsonObject(raw)) return null;
  const sel = isJsonObject(raw.selection) ? raw.selection : {};
  const days = raw.activeSinceDays;
  return {
    selection: {
      mode: sel.mode === "some" ? "some" : "all",
      collectionIds: list(sel.collectionIds).filter(
        (x): x is string => typeof x === "string"
      ),
    },
    includeUnsubscribed: raw.includeUnsubscribed === true,
    activeSinceDays:
      typeof days === "number" && Number.isInteger(days) && days > 0
        ? days
        : null,
    fieldMap: list(raw.fieldMap).map(toMapping).filter(present),
    duplicates: oneOf(DUPLICATES, raw.duplicates, "fill_empty"),
    sourceTag: str(raw.sourceTag),
    consent: oneOf(CONSENTS, raw.consent, "keep"),
    schedule: oneOf(SCHEDULES, raw.schedule, "once"),
  };
}

function toPreviewRow(raw: unknown): MigratePreviewRow | null {
  if (!isJsonObject(raw)) return null;
  const fields: Record<string, string> = {};
  if (isJsonObject(raw.fields)) {
    for (const [k, v] of Object.entries(raw.fields)) {
      if (typeof v === "string") fields[k] = v;
    }
  }
  return {
    email: str(raw.email),
    wallet: str(raw.wallet),
    name: str(raw.name),
    collections: list(raw.collections).filter(
      (x): x is string => typeof x === "string"
    ),
    fields,
  };
}

export function toPreview(raw: unknown): MigratePreview {
  const body = isJsonObject(raw) ? raw : {};
  return {
    rows: list(body.rows).map(toPreviewRow).filter(present),
    total: count(body.total),
  };
}
