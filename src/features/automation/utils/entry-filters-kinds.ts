import type { EmailKind } from "@/automation/contracts";

/** Classifier order: the two kinds people ask about first. */
export const EMAIL_KINDS: readonly EmailKind[] = [
  "company",
  "personal",
  "disposable",
  "wallet_placeholder",
  "invalid",
  "unknown",
];

export const EMAIL_KIND_LABELS: Record<EmailKind, string> = {
  company: "Company",
  personal: "Personal",
  disposable: "Disposable",
  wallet_placeholder: "Wallet only",
  invalid: "Invalid",
  unknown: "Unknown",
};

export const isEmailKind = (value: unknown): value is EmailKind =>
  typeof value === "string" &&
  (EMAIL_KINDS as readonly string[]).includes(value);
