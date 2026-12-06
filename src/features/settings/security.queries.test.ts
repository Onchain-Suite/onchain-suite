import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { userProfileKeys } from "./profile.queries";
import { securityKeys, securityQueries } from "./security.queries";

const { passkey } = vi.hoisted(() => ({
  passkey: { getSecurityStatus: vi.fn(), listPasskeys: vi.fn() },
}));
vi.mock("@/lib/passkey", () => passkey);

describe("security and profile keys", () => {
  it("keep the old shapes", () => {
    expect(securityKeys.status()).toEqual(["security-status"]);
    expect(securityKeys.passkeys()).toEqual(["settings", "passkeys"]);
    expect(userProfileKeys.detail()).toEqual(["settings", "profile"]);
    expect(securityQueries.status().queryKey).toEqual(securityKeys.status());
    expect(securityQueries.passkeys().queryKey).toEqual(
      securityKeys.passkeys()
    );
  });

  it("forwards the abort signal to the readers", async () => {
    passkey.getSecurityStatus.mockResolvedValue({ twoFactorAllowed: true });
    passkey.listPasskeys.mockResolvedValue([]);
    const qc = new QueryClient();
    await qc.fetchQuery(securityQueries.status());
    await qc.fetchQuery(securityQueries.passkeys());
    expect(passkey.getSecurityStatus.mock.calls[0]?.[0]).toBeInstanceOf(
      AbortSignal
    );
    expect(passkey.listPasskeys.mock.calls[0]?.[0]).toBeInstanceOf(AbortSignal);
  });

  it("propagates a rejection", async () => {
    passkey.getSecurityStatus.mockRejectedValueOnce(new Error("offline"));
    await expect(
      new QueryClient().fetchQuery(securityQueries.status())
    ).rejects.toThrow("offline");
  });
});
