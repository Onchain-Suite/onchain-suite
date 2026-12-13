import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  TOP_UP_MAX_USD,
  TOP_UP_MIN_USD,
} from "@/settings/constants/payg-wallet";
import type { PaygTopUpState } from "@/settings/hooks/use-payg-top-up";

export interface PaygTopUpDialogProps {
  topUp: PaygTopUpState;
}

/** Asks how much to add to the wallet, then goes to the crypto checkout. */
export function PaygTopUpDialog({ topUp }: PaygTopUpDialogProps) {
  const { open, setOpen, amount, setAmount, isStarting, submit } = topUp;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-medium">
            Top up usage wallet
          </DialogTitle>
          <DialogDescription>
            Pay with crypto via checkout - the balance credits automatically
            once the payment confirms.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="topup-amount">Amount (USD, $10–$1,000)</Label>
          <Input
            id="topup-amount"
            type="number"
            min={TOP_UP_MIN_USD}
            max={TOP_UP_MAX_USD}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isStarting}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={isStarting}>
            {isStarting ? "Starting…" : "Continue to checkout"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
