import { Button } from "@/components/ui/button";

import { PaygWalletIcon } from "./payg-wallet-icon";
import { PAYG_PANEL_CLASS } from "@/settings/constants/payg-wallet";

export interface PaygWalletErrorProps {
  isRetrying: boolean;
  onRetry: () => void;
}

/** The wallet card when the balance could not be read. */
export function PaygWalletError({ isRetrying, onRetry }: PaygWalletErrorProps) {
  return (
    <div className={PAYG_PANEL_CLASS}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <PaygWalletIcon />
          <div>
            <div className="text-sm font-medium text-foreground">
              Usage wallet
            </div>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Couldn&apos;t load your usage wallet balance.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          className="rounded-xl"
          disabled={isRetrying}
          onClick={onRetry}
        >
          {isRetrying ? "Retrying…" : "Retry"}
        </Button>
      </div>
    </div>
  );
}
