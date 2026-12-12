"use client";

import PasskeyAddForm from "./passkeys/passkey-add-form";
import PasskeyList from "./passkeys/passkey-list";
import PasskeysEmptyState from "./passkeys/passkeys-empty-state";
import PasskeysHeader from "./passkeys/passkeys-header";
import PasskeysLoadError from "./passkeys/passkeys-load-error";
import PasskeysSkeleton from "./passkeys/passkeys-skeleton";
import { usePasskeys } from "@/settings/hooks/use-passkeys";

const PasskeysSection = () => {
  const passkeys = usePasskeys();
  const { view } = passkeys;

  return (
    <div className="space-y-4 border-t border-border/40 pt-6">
      <PasskeysHeader
        showAddButton={passkeys.showHeaderAddButton}
        addDisabled={passkeys.addPending}
        onAdd={passkeys.startAdding}
      />

      {passkeys.webAuthnSupported === false ? (
        <div className="rounded-xl border border-dashed border-border/60 bg-card p-4 text-sm text-muted-foreground">
          Passkeys aren&apos;t supported in this browser. Try a recent version
          of Chrome, Safari, or Edge.
        </div>
      ) : null}

      {passkeys.isAdding ? (
        <PasskeyAddForm
          pending={passkeys.addPending}
          onSubmit={passkeys.submitAdd}
          onCancel={passkeys.cancelAdding}
        />
      ) : null}

      {view === "loading" ? <PasskeysSkeleton /> : null}
      {view === "error" ? <PasskeysLoadError onRetry={passkeys.retry} /> : null}
      {view === "empty" ? (
        <PasskeysEmptyState
          webAuthnSupported={passkeys.webAuthnSupported}
          isAdding={passkeys.isAdding}
          addDisabled={passkeys.addPending}
          onAdd={passkeys.startAdding}
        />
      ) : null}
      {view === "list" ? (
        <PasskeyList
          passkeys={passkeys.passkeys}
          renamingId={passkeys.renamingId}
          deletingId={passkeys.deletingId}
          onRename={passkeys.rename}
          onDelete={passkeys.remove}
        />
      ) : null}
    </div>
  );
};

export default PasskeysSection;
