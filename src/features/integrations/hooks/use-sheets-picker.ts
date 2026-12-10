"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { connectionsKeys } from "../connections.queries";
import type { GoogleSheetsConnectionBody } from "../contracts";
import { googleSheetsService } from "../google-sheets.service";
import type { GooglePicker } from "../types/google-picker";
import { ConnectionsError } from "../utils/connection-errors";
import { readPickerResponse } from "../utils/google-picker-result";
import { loadGooglePicker } from "../utils/load-google-picker";
import { useConnectionMutations } from "./use-connections";

export type SheetsPickerState =
  | { status: "idle" }
  | { status: "loading" }
  /** Google's picker is on screen; the connect dialog steps aside. */
  | { status: "open" }
  | { status: "saving"; name: string | null }
  | { status: "done"; name: string | null }
  | { status: "error"; message: string };

export interface SheetsPicker {
  state: SheetsPickerState;
  /** True while Google's picker is on screen. */
  isOpen: boolean;
  open: () => void;
  reset: () => void;
}

const message = (e: unknown) =>
  e instanceof Error && e.message ? e.message : "Something went wrong.";

/**
 * "Choose a sheet with Google": fetch a picker token, load Google's Picker,
 * open it on spreadsheets, and save the sheet picked as an OAuth connection.
 *
 * Used by the connect dialog itself rather than the Sheets panel inside it:
 * the dialog closes while the Picker is up (a modal dialog's focus trap and
 * pointer lock would stop the Picker taking clicks or typing), which unmounts
 * the panel, and the pick still has to land somewhere.
 */
export function useSheetsPicker(): SheetsPicker {
  const { organizationId } = useAccountOrg();
  const { mutate: saveConnection } = useConnectionMutations().save;
  const qc = useQueryClient();
  const [state, setState] = useState<SheetsPickerState>({ status: "idle" });
  const pickerRef = useRef<GooglePicker | null>(null);
  const busy = state.status === "loading" || state.status === "open";

  const dispose = () => {
    pickerRef.current?.dispose();
    pickerRef.current = null;
  };

  useEffect(() => dispose, []);

  const saveSheet = useCallback(
    (id: string, name: string | null) => {
      setState({ status: "saving", name });
      const body: GoogleSheetsConnectionBody = {
        auth: "oauth",
        spreadsheetId: id,
      };
      saveConnection(
        { connector: "googlesheets", credentials: { ...body } },
        {
          onSuccess: (conn) => {
            setState({ status: "done", name });
            if (conn.verified) {
              toast.success(name ? `${name} connected` : "Sheet connected");
            }
          },
          onError: (e) => setState({ status: "error", message: message(e) }),
        }
      );
    },
    [saveConnection]
  );

  const open = useCallback(() => {
    if (busy) return;
    setState({ status: "loading" });
    const run = async () => {
      const token = await googleSheetsService.pickerToken(
        organizationId ?? undefined
      );
      const ns = await loadGooglePicker();
      dispose();
      const picker = new ns.PickerBuilder()
        .addView(ns.ViewId.SPREADSHEETS)
        .enableFeature(ns.Feature.NAV_HIDDEN)
        .setTitle("Choose a sheet to import")
        .setOAuthToken(token.accessToken)
        .setDeveloperKey(token.apiKey)
        .setAppId(token.appId)
        .setCallback((data) => {
          const outcome = readPickerResponse(data, ns);
          if (!outcome) return;
          dispose();
          if (outcome.kind === "cancel") setState({ status: "idle" });
          else saveSheet(outcome.id, outcome.name);
        })
        .build();
      pickerRef.current = picker;
      setState({ status: "open" });
      picker.setVisible(true);
    };
    run().catch((e: unknown) => {
      dispose();
      if (e instanceof ConnectionsError && e.status === 409) {
        // The Google sign-in is gone: re-read it so the panel offers it again.
        qc.invalidateQueries({
          queryKey: connectionsKeys.sheetsOauth(organizationId),
        });
        setState({
          status: "error",
          message:
            "Your Google sign-in has ended. Sign in again to choose a sheet.",
        });
        return;
      }
      setState({ status: "error", message: message(e) });
    });
  }, [busy, organizationId, qc, saveSheet]);

  const reset = useCallback(() => {
    dispose();
    setState({ status: "idle" });
  }, []);

  return { state, isOpen: state.status === "open", open, reset };
}
