"use client";

import { useState } from "react";

/**
 * True from the first time `value` is set, and from then on: a lazily loaded
 * dialog mounts when first opened and stays mounted, so it can animate
 * closed and reopen without loading again.
 */
export function useOpenedOnce(value: unknown): boolean {
  const [opened, setOpened] = useState(false);
  if (value && !opened) setOpened(true);
  return opened || Boolean(value);
}
