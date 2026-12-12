"use client";

import { useLayoutEffect, useRef, useState } from "react";

export interface FitScale<T extends HTMLElement> {
  ref: React.RefObject<T | null>;
  scale: number;
}

/**
 * The scale that fits content designed at `designWidth` into the element the
 * ref is attached to, measured once on mount (before paint). Stays at
 * `initial` while the box has no width yet (e.g. a detached or hidden node).
 */
export function useFitScale<T extends HTMLElement>(
  designWidth: number,
  initial: number
): FitScale<T> {
  const ref = useRef<T>(null);
  const [scale, setScale] = useState(initial);
  useLayoutEffect(() => {
    const w = ref.current?.clientWidth;
    if (w) setScale(w / designWidth);
  }, [designWidth]);
  return { ref, scale };
}
