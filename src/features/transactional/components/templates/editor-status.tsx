import type { NoticeClass } from "@/transactional/contracts";
import type { SaveState } from "@/transactional/hooks/use-template-draft";
import { NOTICE_LABEL } from "@/transactional/utils/template-table";

const SAVE_LABEL: Record<SaveState["kind"], string> = {
  saved: "Draft saved",
  pending: "Editing…",
  saving: "Saving…",
  invalid: "Fix the highlighted fields to save",
  error: "Couldn't save",
};

export interface EditorStatusProps {
  state: SaveState;
  latestVersion: number | null;
  unpublished: boolean;
  notice?: NoticeClass;
}

/** "Draft saved · Latest version v3 · Unpublished changes", read aloud. */
export function EditorStatus({
  state,
  latestVersion,
  unpublished,
  notice,
}: EditorStatusProps) {
  const failed = state.kind === "error" || state.kind === "invalid";
  return (
    <p
      className={
        failed ? "text-[12px] text-error" : "text-[12px] text-ink-tertiary"
      }
      aria-live="polite"
    >
      {state.kind === "error" ? state.message : SAVE_LABEL[state.kind]}
      {latestVersion
        ? ` · Latest version v${latestVersion}`
        : " · Never published"}
      {latestVersion && unpublished && state.kind === "saved"
        ? " · Unpublished changes"
        : ""}
      {notice ? ` · ${NOTICE_LABEL[notice]} notice` : ""}
    </p>
  );
}
