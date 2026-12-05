"use client";

import { Alert02Icon, Money01Icon } from "@hugeicons/core-free-icons";
import { useRouter } from "next/navigation";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { AudienceImportEstimate } from "../contracts";

const BanknotesIcon = hugeicon(Money01Icon, "BanknotesIcon");
const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

/** Cents-aware USD: keep two decimals for small amounts so a $0.03 cost or a
 *  $0.90 shortfall never rounds to $0, whole dollars once it passes $100. */
function fmtUsd(value: number): string {
  const digits = Math.abs(value) < 100 ? 2 : 0;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    return `$${value.toFixed(digits)}`;
  }
}

const BILLING_TAB_HREF = "/settings?tab=billing";

export interface ImportGateDialogProps {
  open: boolean;
  estimate: AudienceImportEstimate | null;
  /** Current plan tier name, for the cap-warning copy. */
  planName?: string;
  /** True once the user confirmed and the import is starting. */
  busy?: boolean;
  /** True once the user chose "Upgrade & import" and checkout is being prepared. */
  upgradeBusy?: boolean;
  /** Warn path only: run the import despite the cap overflow (quarantine). */
  onProceed: () => void;
  /**
   * Warn path only: upgrade the plan to cover the whole file and resume the
   * import after payment. When omitted, the cap warning falls back to a plain
   * "Upgrade plan" link to Billing.
   */
  onUpgradeImport?: () => void;
  onClose: () => void;
}

/**
 * Pre-import gate. Driven by {@link AudienceImportEstimate}:
 *
 * - `willExceedBalance` -> BLOCKING. The PAYG wallet can't cover verification;
 *   the only forward action is Top up. There is no "import anyway" - running it
 *   would drive the wallet negative, which is the exact failure this prevents.
 * - otherwise `willExceedCap` -> WARNING. Over-cap rows are quarantined, not
 *   rejected, so the user may Import anyway or Upgrade for more room.
 *
 * The caller only opens this when one of those flags is set; a clean estimate
 * proceeds straight to the import without a dialog.
 */
export function ImportGateDialog({
  open,
  estimate,
  planName,
  busy,
  upgradeBusy,
  onProceed,
  onUpgradeImport,
  onClose,
}: ImportGateDialogProps) {
  const router = useRouter();
  if (!estimate) return null;

  const blocking = estimate.willExceedBalance;
  const tier = planName?.trim() ? planName.trim() : "current plan";
  // Top up at least the shortfall; the wallet card enforces its own $10 floor.
  const topUpAmount = Math.max(10, Math.ceil(estimate.shortfallUsd));

  const goToBilling = (amount?: number) => {
    const href =
      amount !== undefined
        ? `${BILLING_TAB_HREF}&topup=${encodeURIComponent(String(amount))}`
        : BILLING_TAB_HREF;
    router.push(href);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (!next ? onClose() : undefined)}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span
              className={
                blocking
                  ? "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"
                  : "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning-bg text-warning"
              }
            >
              {blocking ? (
                <BanknotesIcon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <ExclamationTriangleIcon
                  className="h-5 w-5"
                  aria-hidden="true"
                />
              )}
            </span>
            <div className="space-y-1">
              <DialogTitle>
                {blocking
                  ? "Top up to run this import"
                  : "This import exceeds your plan"}
              </DialogTitle>
              <DialogDescription>
                {blocking
                  ? `Verifying ${estimate.contacts.toLocaleString()} contacts costs about ${fmtUsd(
                      estimate.estimatedCostUsd
                    )}, and your usage wallet holds ${fmtUsd(
                      estimate.walletBalanceUsd
                    )}.`
                  : `${estimate.overCapBy.toLocaleString()} of these ${estimate.contacts.toLocaleString()} contacts go over your ${tier} limit${
                      estimate.contactLimit !== null
                        ? ` of ${estimate.contactLimit.toLocaleString()}`
                        : ""
                    }.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="rounded-xl border border-border/60 bg-muted/40 p-3 text-sm">
          {blocking ? (
            <dl className="space-y-1.5">
              <Row
                label="Estimated cost"
                value={fmtUsd(estimate.estimatedCostUsd)}
              />
              <Row
                label="Wallet balance"
                value={fmtUsd(estimate.walletBalanceUsd)}
              />
              <Row
                label="Top up at least"
                value={fmtUsd(estimate.shortfallUsd)}
                strong
              />
            </dl>
          ) : (
            <p className="leading-5 text-muted-foreground">
              We&apos;ll import the{" "}
              <span className="font-medium text-foreground">
                {Math.max(
                  0,
                  estimate.contacts - estimate.overCapBy
                ).toLocaleString()}
              </span>{" "}
              that fit and hold the remaining{" "}
              <span className="font-medium text-foreground">
                {estimate.overCapBy.toLocaleString()}
              </span>{" "}
              until you upgrade. Held contacts aren&apos;t billed or messaged.
              {onUpgradeImport ? (
                <>
                  {" "}
                  Or upgrade to cover all{" "}
                  <span className="font-medium text-foreground">
                    {estimate.contacts.toLocaleString()}
                  </span>{" "}
                  and we&apos;ll import them in the background after payment.
                </>
              ) : null}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          {blocking ? (
            <>
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                className="rounded-xl"
                onClick={() => goToBilling(topUpAmount)}
              >
                Top up {fmtUsd(topUpAmount)}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                className="rounded-xl"
                disabled={Boolean(busy) || Boolean(upgradeBusy)}
                onClick={onProceed}
              >
                {busy ? "Starting…" : "Import anyway"}
              </Button>
              {onUpgradeImport ? (
                <Button
                  className="rounded-xl"
                  disabled={Boolean(busy) || Boolean(upgradeBusy)}
                  onClick={onUpgradeImport}
                >
                  {upgradeBusy ? "Preparing…" : "Upgrade & import"}
                </Button>
              ) : (
                <Button
                  className="rounded-xl"
                  disabled={busy}
                  onClick={() => goToBilling()}
                >
                  Upgrade plan
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface RowProps {
  label: string;
  value: string;
  strong?: boolean;
}

function Row({ label, value, strong }: RowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={
          strong
            ? "font-semibold text-foreground"
            : "font-medium text-foreground"
        }
      >
        {value}
      </dd>
    </div>
  );
}
