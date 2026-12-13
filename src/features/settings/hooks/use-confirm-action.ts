import { useState } from "react";

export interface ConfirmAction<T> {
  /** What the user asked to act on; null while the dialog is closed. */
  target: T | null;
  /** Open the dialog for this target. */
  request: (target: T) => void;
  /** Close the dialog without acting. */
  close: () => void;
  /**
   * Run the action for the pending target. `run` gets a `done` callback to
   * call once the action succeeded, which closes the dialog; until then it
   * stays open (so a failure can be retried or cancelled).
   */
  confirm: (run: (target: T, done: () => void) => void) => void;
}

/** The pending target of a destructive action awaiting confirmation. */
export function useConfirmAction<T = true>(): ConfirmAction<T> {
  const [target, setTarget] = useState<T | null>(null);
  return {
    target,
    request: setTarget,
    close: () => setTarget(null),
    confirm: (run) => {
      if (target !== null) run(target, () => setTarget(null));
    },
  };
}
