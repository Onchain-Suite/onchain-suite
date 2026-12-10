"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { connectionsKeys } from "@/integrations/connections.queries";
import type { GoogleSheetsOauthStatus } from "@/integrations/contracts";
import { googleSheetsService } from "@/integrations/google-sheets.service";
import type { SheetsPicker } from "@/integrations/hooks/use-sheets-picker";
import { sheetsOauthReturnTo } from "@/integrations/utils/google-oauth-return";

export interface SheetsGooglePickerProps {
  status: GoogleSheetsOauthStatus;
  picker: SheetsPicker;
  /** A sheet is already connected, so the button picks a different one. */
  hasSheet: boolean;
}

/**
 * "Choose a sheet with Google": sign in once, then pick from Google's own
 * file picker. Picking grants access to that one file, so there is nothing to
 * share and no id to copy.
 */
export function SheetsGooglePicker({
  status,
  picker,
  hasSheet,
}: SheetsGooglePickerProps) {
  const { organizationId } = useAccountOrg();
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const signIn = useMutation({
    mutationFn: () =>
      googleSheetsService.startOauth(
        sheetsOauthReturnTo(window.location.pathname, window.location.search),
        organizationId ?? undefined
      ),
    onSuccess: (url) => window.location.assign(url),
  });

  const signOut = useMutation({
    mutationFn: () =>
      googleSheetsService.disconnect(organizationId ?? undefined),
    onSuccess: () => {
      qc.setQueryData<GoogleSheetsOauthStatus>(
        connectionsKeys.sheetsOauth(organizationId),
        { ...status, connected: false, email: null }
      );
      picker.reset();
      toast.success("Google signed out");
    },
    onError: (e) => toast.error(e.message),
  });

  const { state } = picker;
  const busy =
    signIn.isPending ||
    state.status === "loading" ||
    state.status === "open" ||
    state.status === "saving";

  const label = signIn.isPending
    ? "Opening Google…"
    : state.status === "loading"
      ? "Opening the picker…"
      : status.connected && hasSheet
        ? "Choose another sheet"
        : "Choose a sheet with Google";

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/40 p-3">
      <p className="text-sm text-foreground">
        {status.connected
          ? "Pick the sheet in Google's file picker. Only that file is shared with us."
          : "Sign in with Google and pick the sheet. Only that file is shared with us."}
      </p>
      <Button
        size="sm"
        className="self-start"
        disabled={busy}
        onClick={() => (status.connected ? picker.open() : signIn.mutate())}
      >
        {label}
      </Button>

      {state.status === "saving" ? (
        <p className="text-xs text-muted-foreground">
          Connecting {state.name ? `“${state.name}”` : "the sheet"}…
        </p>
      ) : state.status === "done" && state.name ? (
        <p className="text-xs text-muted-foreground">
          Importing from <span className="text-foreground">“{state.name}”</span>
          .
        </p>
      ) : state.status === "error" ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}
      {signIn.error ? (
        <p className="text-xs text-destructive">{signIn.error.message}</p>
      ) : null}

      {status.connected ? (
        <p className="text-xs text-muted-foreground">
          Signed in as{" "}
          <span className="text-foreground">
            {status.email ?? "your Google account"}
          </span>
          {" · "}
          <button
            type="button"
            className="font-medium underline-offset-4 transition-colors hover:text-foreground hover:underline"
            disabled={signOut.isPending}
            onClick={() => setConfirming(true)}
          >
            Disconnect Google
          </button>
        </p>
      ) : null}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Google?</AlertDialogTitle>
            <AlertDialogDescription>
              We stop reading sheets as {status.email ?? "this Google account"}.
              Contacts already imported stay. A sheet picked through it
              can&apos;t sync again until you sign in again or share it with our
              account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => signOut.mutate()}>
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
