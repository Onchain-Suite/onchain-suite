import type { SenderIdentity } from "@/settings/contracts";

export type SenderStatusTone = "success" | "danger" | "pending";

export function senderStatusTone(
  status: SenderIdentity["status"]
): SenderStatusTone {
  if (status === "verified") return "success";
  if (status === "failed") return "danger";
  return "pending";
}

export function senderStatusLabel(status: SenderIdentity["status"]): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

/** Only a verified sender that is not already the default can become it. */
export function canMakeDefault(sender: SenderIdentity): boolean {
  return !sender.isDefault && sender.status === "verified";
}

/** Every sender that has not verified (pending or failed) can be rechecked. */
export function canRecheck(sender: SenderIdentity): boolean {
  return sender.status !== "verified";
}

/** Whether the typed display name is what the sender already has. */
export function isRenameUnchanged(
  typed: string,
  current: string | undefined | null
): boolean {
  return typed.trim() === (current ?? "").trim();
}
