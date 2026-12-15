"use client";

import { useEffect, useRef, useState } from "react";

export interface FaviconMarkProps {
  /** The vendor's favicon URL (faviconFor). */
  src: string;
  /** Shown instead when the favicon does not load. */
  letter: string;
  /** The box it sits in, in CSS pixels: the image never grows past its own
   *  size (support CSS caps it), so a small favicon stays sharp. */
  size: number;
}

/**
 * A vendor favicon, falling back to its initial when the request fails. The
 * caller draws the box around it, on the server; this leaf is only the image
 * and its error state, so the grid around it stays server-rendered.
 */
export function FaviconMark({ src, letter, size }: FaviconMarkProps) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // An error before hydration fires no onError: catch it from the element.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) return <>{letter}</>;
  return (
    // A vendor's own host, not an image-optimizer origin (as the app does).
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className="sp-favicon-img"
      onError={() => setFailed(true)}
    />
  );
}
