import { formatUsd as formatUsdShared } from "@/utils/number-format";

/** USD through the shared formatter; unknown renders as "-" (directive 6). */
export const formatUsd = (value: number | null | undefined): string =>
  formatUsdShared(value);

export type ActivityIconKind =
  "open" | "click" | "chain" | "tag" | "profile" | "other";

export const activityIconKind = (type: string): ActivityIconKind => {
  const t = type.toLowerCase();
  if (t.includes("open")) return "open";
  if (t.includes("click")) return "click";
  if (t.includes("tx") || t.includes("swap") || t.includes("stake"))
    return "chain";
  if (t.includes("tag")) return "tag";
  if (t.includes("profile")) return "profile";
  return "other";
};

export type ProfileStatusTone = "verified" | "pending" | "other";

export const profileStatusTone = (value: string): ProfileStatusTone =>
  value === "verified" || value === "pending" ? value : "other";

export const PROFILE_STATUS_CLASSES: Record<ProfileStatusTone, string> = {
  verified: "border-success/20 bg-success/10 text-success",
  pending: "border-warning/20 bg-warning/10 text-warning",
  other: "border-error/20 bg-error/10 text-error",
};

export type EmailStatusTone = "clicked" | "opened" | "bounced" | "other";

export const emailStatusTone = (status: string): EmailStatusTone =>
  status === "clicked" || status === "opened" || status === "bounced"
    ? status
    : "other";

export const EMAIL_STATUS_BADGE_CLASSES: Record<EmailStatusTone, string> = {
  clicked: "bg-success/10 text-success ring-1 ring-success/20",
  opened: "bg-info/10 text-info ring-1 ring-info/20",
  bounced: "bg-error/10 text-error ring-1 ring-error/20",
  other: "bg-muted text-muted-foreground ring-1 ring-border",
};

export type ChurnTone = "high" | "medium" | "low";

export const churnTone = (risk: string | undefined): ChurnTone =>
  risk === "high" || risk === "medium" ? risk : "low";

export const CHURN_ICON_CLASSES: Record<ChurnTone, string> = {
  high: "text-error",
  medium: "text-warning",
  low: "text-success",
};

export const CHURN_BADGE_CLASSES: Record<ChurnTone, string> = {
  high: "bg-error/10 text-error ring-1 ring-error/20",
  medium: "bg-warning/10 text-warning ring-1 ring-warning/20",
  low: "bg-success/10 text-success ring-1 ring-success/20",
};

export const CHURN_LABELS: Record<ChurnTone, string> = {
  high: "High Risk",
  medium: "Medium Risk",
  low: "Low Risk",
};
