"use client";

import { type ReactNode, useEffect, useRef } from "react";

export interface PlayWhenVisibleProps {
  className?: string;
  children: ReactNode;
}

/**
 * Wraps a CSS-animated region and marks it `data-paused` while it is off
 * screen, so its looping keyframes stop costing frames (support.css pauses
 * every animation under `[data-paused]`). The children stay server-rendered;
 * this leaf only owns the observer. Without JS the animations simply run.
 * The region is decorative, so it is hidden from assistive tech.
 */
export function PlayWhenVisible({ className, children }: PlayWhenVisibleProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-paused", !entry?.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className} aria-hidden="true">
      {children}
    </div>
  );
}
