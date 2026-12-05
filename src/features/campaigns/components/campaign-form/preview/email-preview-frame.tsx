"use client";

import { useEffect, useRef, useState } from "react";

interface EmailPreviewFrameProps {
  html: string;
}

// Emails are authored at a fixed 600px design width.
const BASE_WIDTH = 600;

export function EmailPreviewFrame({ html }: EmailPreviewFrameProps) {
  // Instead of letting that 600px table overflow a narrower preview column,
  // render at 600px and scale the whole frame down to the container width so
  // it ALWAYS fits. The rendered height is measured from the content
  // (same-origin, scripts still blocked) so the frame hugs the email with no
  // letterboxing.
  const wrapRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(BASE_WIDTH);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      // Cap at 1 so we never upscale (blurry) - only shrink to fit.
      if (w > 0) setScale(Math.min(1, w / BASE_WIDTH));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const measure = () => {
    try {
      const h = iframeRef.current?.contentDocument?.body?.scrollHeight;
      if (h && h > 0) setContentHeight(h);
    } catch {
      // Shouldn't happen for srcDoc; keep the fallback height.
    }
  };

  return (
    <div
      ref={wrapRef}
      className="w-full overflow-hidden bg-white"
      style={{ height: Math.round(contentHeight * scale) }}
    >
      <iframe
        ref={iframeRef}
        title="Email HTML preview"
        srcDoc={html}
        onLoad={measure}
        // allow-same-origin (no allow-scripts) lets us read the rendered height
        // to size the frame; scripts in the template still can't run.
        sandbox="allow-same-origin"
        style={{
          width: BASE_WIDTH,
          height: contentHeight,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          border: "none",
        }}
      />
    </div>
  );
}
