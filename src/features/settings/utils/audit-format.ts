import { AUDIT_AREA_LABEL } from "../constants/audit";

/** "just now", "5m ago", ... up to 30 days, then a short date; "" if invalid. */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const secs = Math.max(0, Math.round((now - then) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(then).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Up to two capitalised initials; "?" for a blank label. */
export function initials(label: string): string {
  const parts = label.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

/** The chip/row label for an area id; unknown ids show as-is. */
export function areaLabel(area: string): string {
  return AUDIT_AREA_LABEL[area] ?? area;
}

export type AuditView = "loading" | "error" | "empty" | "list";

export function resolveAuditView(
  isPending: boolean,
  isError: boolean,
  entryCount: number
): AuditView {
  if (isPending) return "loading";
  if (isError) return "error";
  return entryCount === 0 ? "empty" : "list";
}
