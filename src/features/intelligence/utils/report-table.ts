import type { IntelligenceReportColumn } from "../contracts";
import { formatNumericCell } from "./result-format";
import { preferFormattedCell } from "@/intelligence/utils";

export const walletColumnKeys = (
  columns: Pick<IntelligenceReportColumn, "key" | "type">[]
): Set<string> =>
  new Set(columns.filter((c) => c.type === "wallet").map((c) => c.key));

/** Display text of one table cell. Null/undefined render as empty text. */
export const reportCellText = (
  row: Record<string, unknown>,
  column: string,
  walletColumns: ReadonlySet<string>
): string => {
  const value = preferFormattedCell(row, column);
  if (value === null || value === undefined) return "";
  if (walletColumns.has(column)) return String(value);
  return formatNumericCell(column, value, row) ?? String(value);
};

export interface VirtualRange {
  start: number;
  end: number;
}

export interface VirtualPadding {
  top: number;
  bottom: number;
}

/** Spacer heights above/below the rendered virtual window. */
export const virtualPadding = (
  items: readonly VirtualRange[],
  total: number
): VirtualPadding =>
  items.length > 0
    ? { top: items[0].start, bottom: total - items[items.length - 1].end }
    : { top: 0, bottom: 0 };
