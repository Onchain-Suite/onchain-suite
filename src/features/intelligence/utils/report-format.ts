import { formatNumber } from "@/utils/number-format";

export const prettifyLabel = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

/** Middle-ellipsis ("…") shortener; short values pass through untouched. */
export const truncateMiddle = (value: string, start = 6, end = 4) =>
  value.length <= start + end + 3
    ? value
    : `${value.slice(0, start)}…${value.slice(-end)}`;

export const formatAxisTick = (value: unknown): string => {
  if (typeof value === "number") return formatNumber(value, { compact: true });
  const text = String(value ?? "");
  // Date-ish x values render as short dates; long identifiers get shortened.
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
    }
  }
  return text.length > 14 ? truncateMiddle(text, 8, 4) : text;
};

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

/** Trigger a browser download for a blob/data URL without leaving the page. */
export const triggerDownload = (href: string, filename: string) => {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
};
