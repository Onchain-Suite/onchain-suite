"use client";

import { useEffect, useRef, useState } from "react";

import {
  THUMB_BASE_HEIGHT,
  THUMB_BASE_WIDTH,
  THUMB_INITIAL_SCALE,
} from "@/campaigns/constants/template-selector";

interface TemplateThumbProps {
  html: string;
  title: string;
}

/**
 * Renders an email's HTML as a thumbnail that always fills its card. The email
 * is laid out at a fixed 600px design width inside an iframe, then scaled by
 * (container width / 600) via a ResizeObserver - so the preview fits any card
 * size instead of overflowing/underflowing a hard-coded scale.
 */
export function TemplateThumb({ html, title }: TemplateThumbProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(THUMB_INITIAL_SCALE);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / THUMB_BASE_WIDTH);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-email-canvas">
      <iframe
        title={title}
        sandbox="allow-same-origin"
        srcDoc={html}
        className="origin-top-left border-0"
        style={{
          width: `${THUMB_BASE_WIDTH}px`,
          height: `${THUMB_BASE_HEIGHT}px`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          pointerEvents: "none",
        }}
        loading="lazy"
      />
    </div>
  );
}
