/** The error's own message when it has one, otherwise the fallback copy. */
export const passkeyErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message.trim().length > 0
    ? error.message
    : fallback;

export type PasskeysView = "loading" | "error" | "empty" | "list";

interface PasskeysViewInput {
  isPending: boolean;
  isError: boolean;
  count: number;
}

/** Which body the passkeys section shows; loading wins over error over empty. */
export function getPasskeysView({
  isPending,
  isError,
  count,
}: PasskeysViewInput): PasskeysView {
  if (isPending) return "loading";
  if (isError) return "error";
  return count === 0 ? "empty" : "list";
}

export type PasskeyRenameOutcome =
  { kind: "empty" } | { kind: "unchanged" } | { kind: "rename"; name: string };

/** What saving a rename draft should do, given the passkey's current name. */
export function resolvePasskeyRename(
  draft: string,
  currentName: string | null
): PasskeyRenameOutcome {
  const trimmed = draft.trim();
  if (!trimmed) return { kind: "empty" };
  if (trimmed === (currentName ?? "")) return { kind: "unchanged" };
  return { kind: "rename", name: trimmed };
}
