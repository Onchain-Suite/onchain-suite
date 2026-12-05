"use client";

import { useCallback, useInsertionEffect, useRef } from "react";

/**
 * A callback whose identity never changes but always runs the latest `fn`.
 * Use it for event handlers passed to memoized children, so a handler that
 * closes over fast-changing state doesn't re-render them on every change.
 * Like React's `useEffectEvent` (stable from 19.2): call it from events and
 * effects, never during render.
 */
export function useStableCallback<Args extends unknown[], Result>(
  fn: (...args: Args) => Result
): (...args: Args) => Result {
  const latest = useRef(fn);
  useInsertionEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: Args) => latest.current(...args), []);
}
