import { Wallet01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const WalletIcon = hugeicon(Wallet01Icon, "WalletIcon");

/** The wallet glyph at the start of every state of the wallet card. */
export function PaygWalletIcon() {
  return (
    <WalletIcon
      className="mt-0.5 h-5 w-5 shrink-0 text-primary"
      aria-hidden="true"
    />
  );
}
