import { isJsonObject } from "@/lib/utils";

import {
  NOISE_COLUMNS,
  STRUCTURED_TABLE_COLUMN_LIMIT,
} from "@/features/intelligence/constants/query";
import type { StructuredResultRow } from "@/features/intelligence/types/query";
import { dropFormattedSiblingColumns } from "@/features/intelligence/utils";

export const asRecord = (row: unknown): Record<string, unknown> =>
  isJsonObject(row) ? (row as Record<string, unknown>) : { value: row };

/** True when a cell holds nothing worth a column: null/undefined/""/[]/{}. */
export const isEmptyCell = (value: unknown): boolean => {
  if (value === null || value === undefined || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
};

export const prettifyColumnLabel = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

export const columnsFromRows = (rows: Array<Record<string, unknown>>) => {
  const keys = new Set<string>();
  for (const r of rows) {
    Object.keys(r).forEach((k) => keys.add(k));
  }
  return dropFormattedSiblingColumns(Array.from(keys));
};

export const pickUnknownArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (isJsonObject(value) && Array.isArray(value.items)) return value.items;
  if (isJsonObject(value) && Array.isArray(value.data)) return value.data;
  return [];
};

export const pickFirstText = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
};

export const hashString = (value: string) => {
  let hash = 5381;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
};

export const asKeyText = (value: unknown) => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : undefined;
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  return undefined;
};

export const createStructuredRowKey = (
  row: StructuredResultRow,
  preferredColumns: Array<string | null | undefined>,
  scope: string
) => {
  const preferred = preferredColumns
    .filter((column): column is string => typeof column === "string")
    .map((column) => column.trim())
    .filter((column) => column.length > 0);
  const preferredValue = preferred
    .map((column) => asKeyText(row[column]))
    .find(Boolean);
  const idValue = pickFirstText(
    row.id,
    row.uuid,
    row.request_id,
    row.requestId,
    row.tx_hash,
    row.transaction_hash,
    row.hash,
    row.address,
    row.wallet_address,
    row.wallet,
    row.owner,
    row.from_address,
    row.to_address,
    row.contract_address,
    row.symbol,
    row.name
  );
  const seed = [scope, idValue, preferredValue].filter(Boolean).join("|");
  const fallbackSeed =
    seed.length > 0
      ? seed
      : [scope, JSON.stringify(row)].filter(Boolean).join("|");
  return `${scope}-${hashString(fallbackSeed)}`;
};

/**
 * Columns the structured result table renders: non-empty columns, minus internal
 * bookkeeping columns unless the caller asked for them by name, narrowed to the
 * caller's preferred list, capped at the visible limit.
 */
export const selectVisibleColumns = (
  rows: StructuredResultRow[],
  preferredColumns?: string[]
): string[] => {
  // Drop columns that are empty in every row (e.g. an always-{} `sentAt`), so the
  // table shows signal, not "{}"/"-" filler.
  const nonEmptyColumns = columnsFromRows(rows).filter(
    (column) => !rows.every((row) => isEmptyCell(row[column]))
  );
  // Then drop internal-noise columns unless the caller explicitly asked for them.
  const explicit = new Set(
    (preferredColumns ?? []).map((c) => c.toLowerCase())
  );
  const denoisedColumns = nonEmptyColumns.filter(
    (column) =>
      !NOISE_COLUMNS.has(column.toLowerCase()) ||
      explicit.has(column.toLowerCase())
  );
  // Never blank the table: if denoising removed everything, fall back to the
  // non-empty set so there is always something to render.
  const allColumns =
    denoisedColumns.length > 0 ? denoisedColumns : nonEmptyColumns;
  const selectedColumns =
    preferredColumns && preferredColumns.length > 0
      ? preferredColumns.filter((column) => allColumns.includes(column))
      : allColumns;
  return selectedColumns.slice(0, STRUCTURED_TABLE_COLUMN_LIMIT);
};

/** Rows of a SQL run: the fetched page wins over the run response, non-rows become `{ value }`. */
export const toRunRows = (
  fetchedRows: unknown,
  runRows: unknown
): Array<Record<string, unknown>> => {
  const raw = fetchedRows ?? runRows ?? [];
  const arr = Array.isArray(raw) ? raw : [];
  return arr.map(asRecord);
};

const columnKeyOf = (column: unknown): string => {
  if (!isJsonObject(column)) return "";
  if (typeof column.key === "string" && column.key.length > 0)
    return column.key;
  if (typeof column.name === "string" && column.name.length > 0) {
    return column.name;
  }
  return "";
};

/**
 * Column keys for a SQL run. Backend contract: { key, label?, type? } (older
 * responses used `name`). Falls back to the keys found in the rows.
 */
export const toRunColumnKeys = (
  columns: unknown,
  rows: Array<Record<string, unknown>>
): string[] => {
  if (Array.isArray(columns) && columns.length > 0) {
    const keys = columns.map(columnKeyOf).filter((c) => c.length > 0);
    if (keys.length > 0) return keys;
  }
  return columnsFromRows(rows);
};

/** Map column key to the friendly header label from the backend column metadata. */
export const toRunColumnLabels = (columns: unknown): Map<string, string> => {
  const map = new Map<string, string>();
  if (!Array.isArray(columns)) return map;
  for (const c of columns) {
    if (!isJsonObject(c)) continue;
    const key = columnKeyOf(c);
    if (!key) continue;
    if (typeof c.label === "string" && c.label.length > 0) {
      map.set(key, c.label);
    }
  }
  return map;
};
