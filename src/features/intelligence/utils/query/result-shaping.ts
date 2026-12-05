import { isJsonObject } from "@/lib/utils";
import { parseDisplayNumber } from "@/utils/number-format";

import { asRecord, columnsFromRows, prettifyColumnLabel } from "./row-cells";
import type { ChartSeriesPoint } from "@/features/intelligence/components/query/chat-result-card";
import {
  CHART_LABEL_COLUMNS,
  CHART_VALUE_COLUMNS,
  ENVELOPE_COLUMNS,
  GENERIC_RESULT_KINDS,
} from "@/features/intelligence/constants/query";
import type {
  IntelligenceAgentStructuredResult,
  IntelligenceAgentStructuredResultKind,
} from "@/features/intelligence/intelligence.service";
import type { StructuredResultRow } from "@/features/intelligence/types/query";

export const isStructuredResult = (
  value: unknown
): value is IntelligenceAgentStructuredResult =>
  isJsonObject(value) &&
  typeof value.kind === "string" &&
  Array.isArray(value.rows);

/**
 * Backend answers occasionally dump the raw tool envelope
 * ("Rendered multichain_transactions result: { ... }") instead of prose -
 * never show those to users.
 */
export const isRawToolDump = (text: string) => {
  const trimmed = text.trim();
  return (
    // "Rendered <tool> result:" AND the plural "...results:" the list renderer
    // emits for multi-row payloads (e.g. run_intelligence_sql). Either way it is
    // a raw JSON dump, never the prose answer, so it must not render as one.
    /^rendered\s+\S+\s+results?\s*:/i.test(trimmed) ||
    trimmed.startsWith("{") ||
    trimmed.startsWith("[") ||
    /^\d+\.\s*\{/.test(trimmed)
  );
};

export const meaningfulStructuredRows = (
  rows: StructuredResultRow[]
): StructuredResultRow[] => {
  const informativeColumns = columnsFromRows(rows).filter(
    (column) => !ENVELOPE_COLUMNS.has(column.toLowerCase())
  );
  return informativeColumns.length === 0 ? [] : rows;
};

/** Plain-language "nothing found" line, phrased for the result kind. */
export const emptyResultMessage = (
  kind: IntelligenceAgentStructuredResultKind
) => {
  const normalized = String(kind).toLowerCase();
  if (normalized.includes("transaction") || normalized.includes("transfer")) {
    return "No transactions were found for this wallet on the covered chains.";
  }
  if (normalized.includes("holder")) {
    return "No holders were found for this token.";
  }
  if (normalized.includes("balance") || normalized.includes("portfolio")) {
    return "No balances were found for this wallet on the covered chains.";
  }
  if (normalized.includes("nft")) {
    return "No NFTs were found for this wallet.";
  }
  return "Nothing was found for this lookup - there's no matching onchain activity.";
};

// When a row carries both a raw amount ("balance") and its decimal-adjusted
// twin ("balance_formatted", injected by the backend), collapse the pair: the
// readable value takes the base key and the "_formatted" twin is dropped. This
// is why the holders chart and table both show token amounts (131,404) rather
// than raw base units, and never a redundant second column of the same number.
export const foldFormattedTwins = (
  row: Record<string, unknown>
): Record<string, unknown> => {
  const twins = Object.keys(row).filter((key) => key.endsWith("_formatted"));
  if (twins.length === 0) return row;
  const out: Record<string, unknown> = { ...row };
  for (const key of twins) {
    const base = key.slice(0, -"_formatted".length);
    const value = row[key];
    if (
      base.length > 0 &&
      value !== null &&
      value !== undefined &&
      value !== ""
    ) {
      out[base] = value;
    }
    delete out[key];
  }
  return out;
};

export const normalizeStructuredRows = (
  rows: IntelligenceAgentStructuredResult["rows"]
) => rows.map(asRecord).map(foldFormattedTwins);

/**
 * Best-effort chart series from a structured result: pick a label column and a
 * numeric value column, coerce values, and cap at the top 8 rows. Returns [] when
 * no numeric measure is present so the Chart tab is simply hidden (never faked).
 */
export const deriveChatChartSeries = (
  structured: IntelligenceAgentStructuredResult
): ChartSeriesPoint[] => {
  const rows = meaningfulStructuredRows(
    normalizeStructuredRows(structured.rows)
  );
  if (rows.length === 0) return [];
  const labelColumn =
    findPreferredColumn(rows, CHART_LABEL_COLUMNS) ?? columnsFromRows(rows)[0];
  const valueColumn = findPreferredColumn(rows, CHART_VALUE_COLUMNS);
  if (!labelColumn || !valueColumn) return [];
  const points: ChartSeriesPoint[] = [];
  for (const row of rows) {
    // Unknown or non-numeric cells ("5-6", free text) are excluded, never
    // coerced to a digit-stripped number or 0.
    const value = parseDisplayNumber(row[valueColumn]);
    if (value === null) continue;
    const rawLabel = row[labelColumn];
    const label =
      rawLabel === null || rawLabel === undefined
        ? ""
        : String(rawLabel).trim();
    if (label.length === 0) continue;
    points.push({ label, value });
  }
  // A chart earns its place only when there is something to COMPARE: at least
  // two points, a positive total, and more than one distinct value. A pie of
  // all-zeros or identical values (e.g. a wallet list with no conversions) says
  // nothing the table doesn't - so return [] and the Chart tab hides itself,
  // leaving just the table. We don't always need both.
  const trimmed = points.slice(0, 8);
  if (trimmed.length < 2) return [];
  const total = trimmed.reduce(
    (sum, p) => sum + (Number.isFinite(p.value) ? p.value : 0),
    0
  );
  const distinctValues = new Set(trimmed.map((p) => p.value)).size;
  if (total <= 0 || distinctValues < 2) return [];
  return trimmed;
};

export const findPreferredColumn = (
  rows: StructuredResultRow[],
  preferred: string[]
): string | null => {
  const columns = columnsFromRows(rows).map((column) => ({
    raw: column,
    normalized: column.toLowerCase(),
  }));

  for (const key of preferred) {
    const exact = columns.find((column) => column.normalized === key);
    if (exact) return exact.raw;
  }

  for (const key of preferred) {
    const partial = columns.find((column) => column.normalized.includes(key));
    if (partial) return partial.raw;
  }

  return null;
};

/** How a chat answer with a structured result is laid out. */
export interface StructuredAnswerView {
  genericKind: boolean;
  title: string;
  prose: string;
  rows: StructuredResultRow[];
  showTable: boolean;
  showFallback: boolean;
}

/** Decide what to render for an assistant message that carries a structured result. */
export const describeStructuredAnswer = (
  structured: IntelligenceAgentStructuredResult,
  content: string
): StructuredAnswerView => {
  // Generic/SQL kinds have no meaningful title ("Generic Rows"); let the prose
  // speak. Named renderers keep their title.
  const genericKind = GENERIC_RESULT_KINDS.includes(structured.kind);
  const title =
    structured.title && !structured.title.includes("_")
      ? structured.title
      : prettifyColumnLabel(structured.kind);
  // The real answer is the prose. Never fall back to the envelope summary
  // ("Single result object" / "N rows") - it is not an answer.
  const prose = isRawToolDump(content) ? "" : content.trim();
  const rows = meaningfulStructuredRows(
    normalizeStructuredRows(structured.rows)
  );
  // A table earns its place only when it is worth scanning: several rows to
  // compare. A single row (a count, one record) is always covered by the prose -
  // "17 subscribers" needs no "17" table - so with prose present we tabulate
  // only 2+ rows. When there is no prose we still show whatever rows we have, so
  // a message is never blank.
  const showTable = prose.length === 0 ? rows.length > 0 : rows.length >= 2;
  const showFallback = prose.length === 0 && !showTable;
  return { genericKind, title, prose, rows, showTable, showFallback };
};
