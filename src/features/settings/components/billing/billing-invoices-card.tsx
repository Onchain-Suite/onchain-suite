"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { SettingsCard } from "../settings-card";
import { InvoicesTable } from "./invoices-table";
import { useBillingInvoices } from "@/settings/hooks/use-billing-invoices";

const SKELETON_KEYS = ["a", "b", "c"] as const;

/**
 * Customer-facing invoice list (`GET /billing/invoices`): number, description,
 * amount, status and the pay date, with a Pay button that opens the invoice's
 * hosted `payUrl` (Stripe card page; crypto invoices are paid from the wallet).
 * A card subscription's invoices are Stripe's own, and link to its page and PDF.
 */
export function BillingInvoicesCard() {
  const invoices = useBillingInvoices();

  return (
    <SettingsCard
      replayBlock
      title="Invoices"
      description="Your billing history and any amounts due."
    >
      {invoices.isLoading ? (
        <div className="space-y-3">
          {SKELETON_KEYS.map((k) => (
            <Skeleton key={k} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : invoices.isError ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load invoices.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => invoices.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : invoices.isEmpty ? (
        <div className="rounded-xl border border-dashed border-border/60 bg-background/40 px-6 py-10 text-center text-sm text-muted-foreground">
          No invoices yet.
        </div>
      ) : (
        <InvoicesTable
          pager={invoices.pager}
          downloadingId={invoices.downloadingId}
          onDownload={invoices.download}
        />
      )}
    </SettingsCard>
  );
}

export default BillingInvoicesCard;
