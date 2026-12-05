import { safeJsonParse } from "./json";
import type {
  PreviewTable,
  SnippetPreview,
} from "@/audience/types/import-export";

export const cellToString = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return JSON.stringify(v);
};

// Turn an array of JSON objects into a flat preview table (union of keys).
export const objectsToTable = (
  objs: unknown[],
  maxRows = 6
): PreviewTable | null => {
  const records = objs.filter(
    (o): o is Record<string, unknown> =>
      typeof o === "object" && o !== null && !Array.isArray(o)
  );
  if (records.length === 0) return null;
  const headers: string[] = [];
  for (const rec of records.slice(0, maxRows)) {
    for (const k of Object.keys(rec)) if (!headers.includes(k)) headers.push(k);
  }
  if (headers.length === 0) return null;
  const rows = records
    .slice(0, maxRows)
    .map((rec) => headers.map((h) => cellToString(rec[h])));
  return { headers, rows };
};

export const splitCsvLine = (line: string): string[] => {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out.map((v) => v.replace(/^"|"$/g, ""));
};

export const csvToTable = (text: string, maxRows = 6): PreviewTable | null => {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.length > 0);
  if (lines.length === 0) return null;
  const headers = splitCsvLine(lines[0]);
  const rows = lines.slice(1, maxRows + 1).map((line) => {
    const cells = splitCsvLine(line);
    return headers.map((_, i) => cells[i] ?? "");
  });
  return { headers, rows };
};

/** The records of a JSON upload: a bare array, or the `data` array of an object. */
const jsonRecords = (parsed: unknown): unknown[] | null => {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data;
  }
  return null;
};

/**
 * Preview for the first bytes of an upload: a table when the JSON holds
 * objects, otherwise plain text (first records as JSON, or the first lines).
 */
export const buildSnippetPreview = (
  snippet: string,
  isJson: boolean
): SnippetPreview => {
  if (isJson) {
    const records = jsonRecords(safeJsonParse(snippet));
    if (records) {
      const table = objectsToTable(records);
      if (table) return { table, text: "" };
      return {
        table: null,
        text: JSON.stringify(records.slice(0, 3), null, 2),
      };
    }
  }
  return {
    table: null,
    text: snippet.split(/\r?\n/).slice(0, 12).join("\n"),
  };
};
