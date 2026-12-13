"use client";

import { useSyncExternalStore } from "react";

import { isWebAuthnSupported } from "@/lib/passkey";

const subscribe = () => () => {};
const getServerSnapshot = (): boolean | null => null;

/**
 * Whether this browser can do WebAuthn. `null` on the server and during
 * hydration (so SSR and the first client render agree), the real answer after.
 * Browser support never changes, so there is nothing to subscribe to.
 */
export function useWebAuthnSupported(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    isWebAuthnSupported,
    getServerSnapshot
  );
}
