"use client";

import { type FormEvent, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { bpsToPercent, percentToBps } from "@/settings/utils/project-value";

interface FeeRateEditorState {
  draft: string;
  error: string | undefined;
}

export interface UseFeeRateEditorParams {
  feeBps: number | undefined;
  /** Saves integer bps, or `undefined` to clear; rejects when the save fails. */
  onSave: (next: number | undefined) => Promise<unknown>;
}

export interface UseFeeRateEditorResult {
  editing: boolean;
  draft: string;
  error: string | undefined;
  start: () => void;
  cancel: () => void;
  change: (next: string) => void;
  submit: (event: FormEvent) => void;
}

/**
 * Inline editor state for a contract's fee rate: closed (null) until `start`,
 * then a percent draft with its validation error. A bad draft sets the error
 * and never saves; a failed save keeps the editor open (the mutation toasts);
 * a successful one closes it.
 */
export function useFeeRateEditor({
  feeBps,
  onSave,
}: UseFeeRateEditorParams): UseFeeRateEditorResult {
  const [state, setState] = useState<FeeRateEditorState | null>(null);

  const runSubmit = async () => {
    if (!state) return;
    const parsed = percentToBps(state.draft);
    if (!parsed.ok) {
      setState({ ...state, error: parsed.error });
      return;
    }
    try {
      await onSave(parsed.feeBps);
      setState(null);
    } catch {
      // The mutation's onError toasts; keep the editor open to retry.
    }
  };

  return {
    editing: state !== null,
    draft: state?.draft ?? "",
    error: state?.error,
    start: useStableCallback(() =>
      setState({ draft: bpsToPercent(feeBps), error: undefined })
    ),
    cancel: useStableCallback(() => setState(null)),
    change: useStableCallback((next: string) =>
      setState({ draft: next, error: undefined })
    ),
    submit: useStableCallback((event: FormEvent) => {
      event.preventDefault();
      runSubmit().catch(() => undefined);
    }),
  };
}
