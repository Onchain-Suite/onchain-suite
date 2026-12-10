import { describe, expect, it } from "vitest";

import { SDK_CAPTURE, sdkCaptureFor } from "./sdk-capture";
import { SOURCES } from "./sources";

describe("sdkCaptureFor", () => {
  it("covers exactly the sources that arrive on connect", () => {
    const onConnect = SOURCES.filter((s) => s.freshness === "on-connect")
      .map((s) => s.id)
      .sort();
    expect(Object.keys(SDK_CAPTURE).sort()).toEqual(onConnect);
    expect(onConnect).toEqual(["magic", "reown", "web3auth"]);
  });

  it("is null for a source with a real connector", () => {
    expect(sdkCaptureFor("privy")).toBeNull();
    expect(sdkCaptureFor("toString")).toBeNull();
  });

  // Each snippet takes the address from the vendor's client and starts our
  // SDK with it, and sends nothing else.
  it("hands the vendor's address to os.start", () => {
    expect(sdkCaptureFor("reown")?.snippet).toContain("useAppKitAccount()");
    expect(sdkCaptureFor("reown")?.snippet).toContain("os.start(address)");
    expect(sdkCaptureFor("magic")?.snippet).toContain("magic.user.getInfo()");
    expect(sdkCaptureFor("magic")?.snippet).toContain(
      "os.start(publicAddress)"
    );
    expect(sdkCaptureFor("web3auth")?.snippet).toContain("os.start(");
    for (const guide of Object.values(SDK_CAPTURE)) {
      expect(guide.snippet).toContain(
        'import { OnchainSuite } from "@onchainsuite/sdk"'
      );
      expect(guide.snippet).toContain(
        'apiBaseUrl: "https://api.onchainsuite.com"'
      );
      expect(guide.snippet).not.toMatch(/\u2014/);
    }
  });
});
