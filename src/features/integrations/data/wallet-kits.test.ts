import { describe, expect, it } from "vitest";

import { connectorFor } from "./connectors";
import { SOURCES } from "./sources";
import { WALLET_KIT_SOURCE_ID, WALLET_KITS } from "./wallet-kits";

describe("wallet kits", () => {
  it("covers Reown, Web3Auth and Magic, in that order", () => {
    expect(WALLET_KITS.map((k) => k.id)).toEqual([
      "reown",
      "web3auth",
      "magic",
    ]);
  });

  // No server API: they are set up on the Our SDK card, not offered as sources.
  it("is not in the source catalog and has no connector", () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    for (const kit of WALLET_KITS) {
      expect(ids.has(kit.id), kit.id).toBe(false);
      expect(connectorFor(kit.id), kit.id).toBeNull();
    }
    expect(ids.has(WALLET_KIT_SOURCE_ID)).toBe(true);
  });

  // Each snippet takes the address from the kit's client and starts our SDK
  // with it, and sends nothing else.
  it("hands the kit's address to os.start", () => {
    const snippet = (id: string) =>
      WALLET_KITS.find((k) => k.id === id)?.snippet ?? "";
    expect(snippet("reown")).toContain("useAppKitAccount()");
    expect(snippet("reown")).toContain("os.start(address)");
    expect(snippet("magic")).toContain("magic.user.getInfo()");
    expect(snippet("magic")).toContain("os.start(publicAddress)");
    expect(snippet("web3auth")).toContain("os.start(");
    for (const kit of WALLET_KITS) {
      expect(kit.snippet).toContain(
        'import { OnchainSuite } from "@onchainsuite/sdk"'
      );
      expect(kit.snippet).toContain(
        'apiBaseUrl: "https://api.onchainsuite.com"'
      );
      expect(kit.snippet).not.toMatch(/\u2014/);
    }
  });
});
