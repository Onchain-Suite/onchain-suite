import type { WalletKitSnippet } from "../types/sources";

/**
 * Setup for the wallet kits that have no user API and no signup webhooks
 * (Reown, Web3Auth, Magic). They are not sources of their own: the Our SDK
 * card shows these under "Works with your wallet kit". Each snippet takes the
 * address from the kit's own client and hands it to `os.start(address)`, with
 * the kit's EIP-1193 provider as the signer (`provider` in
 * @onchainsuite/sdk's options). Init and start are copied from the SDK
 * README; nothing else is sent, so only the wallet comes through.
 */

/** The catalog source whose detail page carries the wallet-kit setup. */
export const WALLET_KIT_SOURCE_ID = "sdk";

const INIT = `const os = new OnchainSuite("pk_live_…", {
  apiBaseUrl: "https://api.onchainsuite.com",`;

export const SDK_INSTALL = "npm i @onchainsuite/sdk";

export const WALLET_KITS: readonly WalletKitSnippet[] = [
  {
    id: "reown",
    name: "Reown",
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
  {
    id: "web3auth",
    name: "Web3Auth",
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
  {
    id: "magic",
    name: "Magic",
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
];
