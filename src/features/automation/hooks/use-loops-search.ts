"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { LOOPS_SEARCH_DEBOUNCE_MS } from "../constants/loops-list";
import { useLoopsParams } from "./use-loops-params";

interface SearchDraft {
  text: string;
  /** The URL search this draft was last reconciled with. */
  seen: string;
}

/**
 * The search box. The draft text lives here and reaches the URL (and so the
 * request) once typing pauses, trimmed; the debounce is a timer started by the
 * change handler, not an effect. When the URL changes from outside (Back, a
 * shared link) the draft follows it, unless it already says the same thing.
 */
export function useLoopsSearch() {
  const { search, setSearch } = useLoopsParams();
  const [state, setState] = useState<SearchDraft>({
    text: search,
    seen: search,
  });
  let { text } = state;
  if (state.seen !== search) {
    if (text.trim() !== search) text = search;
    setState({ text, seen: search });
  }

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The timer fires later: read the URL value current at that moment.
  const commit = useStableCallback((value: string) => {
    const trimmed = value.trim();
    if (trimmed !== search) setSearch(trimmed);
  });
  const setDraft = useCallback(
    (value: string) => {
      setState((s) => ({ ...s, text: value }));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => commit(value), LOOPS_SEARCH_DEBOUNCE_MS);
    },
    [commit]
  );
  // Nothing may fire after the page is gone.
  useEffect(() => () => clearTimeout(timer.current), []);

  return { draft: text, setDraft };
}
