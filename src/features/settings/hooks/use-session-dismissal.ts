"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
/** Dismissals that could not be written to sessionStorage (private mode). */
const memoryDismissed = new Set<string>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const readDismissed = (key: string): boolean => {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

/** Dismissed on the server so it never flashes into the first paint. */
const getServerSnapshot = () => true;

/**
 * A per-browser-session dismissal flag backed by sessionStorage. Where
 * storage is unavailable it holds for the page's lifetime instead.
 */
export function useSessionDismissal(key: string) {
  const dismissed = useSyncExternalStore(
    subscribe,
    () => memoryDismissed.has(key) || readDismissed(key),
    getServerSnapshot
  );

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(key, "1");
    } catch {
      memoryDismissed.add(key);
    }
    for (const listener of listeners) listener();
  }, [key]);

  return { dismissed, dismiss };
}
