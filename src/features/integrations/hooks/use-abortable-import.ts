"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ConnectionsError } from "../utils/connection-errors";
import { importFailure } from "../utils/content-errors";
import type { ImportedImage } from "../utils/content-import";

export type ImportState =
  | { status: "idle" }
  | { status: "running" }
  | { status: "error"; message: string; retryable: boolean };

/**
 * One export at a time, with a Cancel that really stops it: each run gets its
 * own AbortController, Cancel aborts it, and closing the dialog aborts too.
 * A cancelled run ends quietly, never as an error.
 */
export function useAbortableImport(onDone: (image: ImportedImage) => void) {
  const [state, setState] = useState<ImportState>({ status: "idle" });
  const controller = useRef<AbortController | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => () => controller.current?.abort(), []);

  const run = useCallback(
    async (start: (signal: AbortSignal) => Promise<ImportedImage>) => {
      controller.current?.abort();
      const ctrl = new AbortController();
      controller.current = ctrl;
      setState({ status: "running" });
      try {
        const image = await start(ctrl.signal);
        if (ctrl.signal.aborted) return;
        setState({ status: "idle" });
        done.current(image);
      } catch (e) {
        if (ctrl.signal.aborted) return;
        if (e instanceof ConnectionsError && e.code === "CANCELED") return;
        setState({ status: "error", ...importFailure(e) });
      }
    },
    []
  );

  const cancel = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setState({ status: "idle" });
  }, []);

  return { state, run, cancel };
}
