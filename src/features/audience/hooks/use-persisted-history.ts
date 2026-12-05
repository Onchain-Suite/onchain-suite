"use client";

import { type Dispatch, type SetStateAction, useEffect, useState } from "react";

import { HISTORY_LIMIT } from "@/audience/constants/import-export";
import { parseStoredHistory } from "@/audience/utils/import-export/history";

/**
 * A short job history kept in localStorage: loaded after mount (so SSR and the
 * first client render agree) and written back whenever it changes.
 */
export function usePersistedHistory<T>(
  storageKey: string
): [T[], Dispatch<SetStateAction<T[]>>] {
  const [items, setItems] = useState<T[]>([]);

  useEffect(() => {
    const raw =
      typeof window !== "undefined"
        ? window.localStorage.getItem(storageKey)
        : null;
    setItems(parseStoredHistory<T>(raw));
  }, [storageKey]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(items.slice(0, HISTORY_LIMIT))
    );
  }, [storageKey, items]);

  return [items, setItems];
}
