import type { CSVColumn } from "@/audience/types/import-export";

/** Best-guess target field for a CSV header, or "" to skip it. */
export const autoMapHeader = (header: string): string => {
  const headerLower = header.toLowerCase();
  if (headerLower.includes("email")) return "email";
  if (headerLower.includes("name")) return "name";
  if (headerLower.includes("wallet") || headerLower.includes("address"))
    return "wallet";
  if (headerLower.includes("tag")) return "tags";
  if (headerLower.includes("status")) return "status";
  if (headerLower.includes("chain")) return "chain";
  if (headerLower === "x" || headerLower.includes("twitter")) return "x";
  if (headerLower.includes("telegram")) return "telegram";
  if (headerLower.includes("discord")) return "discord";
  if (headerLower.includes("farcaster") || headerLower.includes("warpcast"))
    return "farcaster";
  return "";
};

const stripQuotes = (v: string) => v.trim().replace(/^"|"$/g, "");

/** Header row + up to three sample values per column, auto-mapped. */
export const parseCsvColumns = (text: string): CSVColumn[] => {
  const lines = text.trim().split("\n");
  const [headerLine] = lines;
  const headers = headerLine.split(",").map(stripQuotes);

  return headers.map((header, index) => {
    const samples: string[] = [];
    for (let i = 1; i < Math.min(4, lines.length); i++) {
      const values = lines[i].split(",").map(stripQuotes);
      if (values[index]) samples.push(values[index]);
    }
    return { header, sample: samples, mappedTo: autoMapHeader(header) };
  });
};

/** `{ header: target }` for the import POST; custom columns become attributes. */
export const buildColumnMapping = (
  columns: CSVColumn[]
): Record<string, string> => {
  const mapping: Record<string, string> = {};
  for (const col of columns) {
    const target = col.mappedTo?.trim();
    if (!target) continue;
    if (target === "custom") {
      const key = col.header.trim().replace(/\s+/g, "_");
      mapping[col.header] = `attributes.${key}`;
      continue;
    }
    mapping[col.header] = target;
  }
  return mapping;
};
