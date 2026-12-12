export type ProfileCardView = "loading" | "error" | "editing" | "summary";

interface ProfileCardViewInput {
  isPending: boolean;
  isError: boolean;
  isEditing: boolean;
}

/**
 * Which body a profile card (details, security) shows: loading wins over error
 * over editing, and the read-only summary is the resting state.
 */
export function getProfileCardView({
  isPending,
  isError,
  isEditing,
}: ProfileCardViewInput): ProfileCardView {
  if (isPending) return "loading";
  if (isError) return "error";
  return isEditing ? "editing" : "summary";
}
