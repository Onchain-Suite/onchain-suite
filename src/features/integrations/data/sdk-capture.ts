import type { SdkCaptureGuide } from "../types/sources";

/**
 * Setup for the wallet-auth vendors we can only hear from through our SDK
 * (no user API, no signup webhooks). Each snippet takes the address from the
 * vendor's own client and hands it to `os.start(address)`, with the vendor's
 * EIP-1193 provider as the signer (`provider` in @onchainsuite/sdk's
 * options). Init and start are copied from the SDK README; nothing else is
 * sent, so only the wallet comes through.
 */

const INIT = `const os = new OnchainSuite("pk_live_…", {
  apiBaseUrl: "https://api.onchainsuite.com",`;

export const SDK_INSTALL = "npm i @onchainsuite/sdk";

export const SDK_CAPTURE: Readonly<Record<string, SdkCaptureGuide>> = {
  reown: {
    hook: "useAppKitAccount()",
    snippet: `import { useAppKitAccount, useAppKitProvider } from "@reown/appkit/react";
import { OnchainSuite } from "@onchainsuite/sdk";
import { useEffect } from "react";

export function OnchainSuiteBridge() {
  const { address, isConnected } = useAppKitAccount();
  const { walletProvider } = useAppKitProvider("eip155");

  useEffect(() => {
    if (!isConnected || !address || !walletProvider) return;
    ${INIT.replace(/\n/g, "\n    ")}
      provider: walletProvider,
    });
    os.start(address);
    return () => os.stop();
  }, [isConnected, address, walletProvider]);

  return null;
}`,
  },
  web3auth: {
    hook: "useWeb3Auth()",
    snippet: `import { useWeb3Auth } from "@web3auth/modal/react";
import { OnchainSuite } from "@onchainsuite/sdk";
import { useEffect } from "react";

export function OnchainSuiteBridge() {
  // useWeb3AuthUser() also has the email; only the wallet is sent.
  const { provider, isConnected } = useWeb3Auth();

  useEffect(() => {
    if (!isConnected || !provider) return;
    ${INIT.replace(/\n/g, "\n    ")}
      provider,
    });
    provider
      .request({ method: "eth_accounts" })
      .then((accounts) => os.start(accounts[0]));
    return () => os.stop();
  }, [isConnected, provider]);

  return null;
}`,
  },
  magic: {
    hook: "magic.user.getInfo()",
    snippet: `import { Magic } from "magic-sdk";
import { OnchainSuite } from "@onchainsuite/sdk";

const magic = new Magic("YOUR_MAGIC_PUBLISHABLE_KEY");

// After a Magic login resolves:
const { publicAddress } = await magic.user.getInfo();
${INIT}
  provider: magic.rpcProvider,
});
await os.start(publicAddress);`,
  },
};

/** The SDK setup for a catalog source, or null when it has a real connector. */
export const sdkCaptureFor = (id: string): SdkCaptureGuide | null =>
  Object.prototype.hasOwnProperty.call(SDK_CAPTURE, id)
    ? SDK_CAPTURE[id]
    : null;
