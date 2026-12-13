import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useWebAuthnSupported } from "./use-webauthn-supported";

const { passkey } = vi.hoisted(() => ({
  passkey: { isWebAuthnSupported: vi.fn() },
}));
vi.mock("@/lib/passkey", () => passkey);

describe("useWebAuthnSupported", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reports support on the client", () => {
    passkey.isWebAuthnSupported.mockReturnValue(true);
    expect(renderHook(() => useWebAuthnSupported()).result.current).toBe(true);
  });

  it("reports a browser without WebAuthn", () => {
    passkey.isWebAuthnSupported.mockReturnValue(false);
    expect(renderHook(() => useWebAuthnSupported()).result.current).toBe(false);
  });
});
