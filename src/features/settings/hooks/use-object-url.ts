"use client";

import { useEffect, useState } from "react";

/**
 * An object URL for a local file, revoked on replacement and unmount. The
 * URL is a browser resource, so it is created and released in an effect.
 */
export function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  return url;
}
