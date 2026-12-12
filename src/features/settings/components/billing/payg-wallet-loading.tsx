import { Skeleton } from "@/components/ui/skeleton";

import { PaygWalletIcon } from "./payg-wallet-icon";
import { PAYG_PANEL_CLASS } from "@/settings/constants/payg-wallet";

/** The wallet card while the balance loads. */
export function PaygWalletLoading() {
  return (
    <div className={PAYG_PANEL_CLASS}>
      <div className="flex items-start gap-3">
        <PaygWalletIcon />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-8 w-32 rounded" />
          <Skeleton className="h-3 w-full max-w-md rounded" />
        </div>
      </div>
    </div>
  );
}
