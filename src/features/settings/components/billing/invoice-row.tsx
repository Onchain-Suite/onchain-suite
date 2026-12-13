import { memo } from "react";

import { NoValue } from "@/components/common/no-value";

import { formatUsd } from "@/utils/number-format";

import { StatusPill } from "../settings-card";
import { InvoiceRowActions } from "./invoice-row-actions";
import type { CustomerInvoice } from "@/billing/contracts";
import {
  invoiceRowDate,
  invoiceStatusLabel,
  invoiceStatusTone,
} from "@/settings/utils/invoice-format";
import { invoiceRowAction } from "@/settings/utils/invoice-row-action";

export interface InvoiceRowProps {
  invoice: CustomerInvoice;
  isDownloading: boolean;
  onDownload: (invoiceId: string) => void;
}

/** One invoice: number, description, amount, status, date and its action. */
export const InvoiceRow = memo(function InvoiceRow({
  invoice,
  isDownloading,
  onDownload,
}: InvoiceRowProps) {
  return (
    <tr className="border-b border-border/50 last:border-0">
      <td className="py-3 pr-4">
        <div className="font-medium text-foreground">
          {invoice.number || "Invoice"}
        </div>
        {invoice.description ? (
          <div className="text-xs text-muted-foreground">
            {invoice.description}
          </div>
        ) : null}
      </td>
      <td className="px-4 py-3 text-right tabular-nums text-foreground">
        {formatUsd(invoice.amountUsd)}
      </td>
      <td className="px-4 py-3">
        <StatusPill tone={invoiceStatusTone(invoice.status ?? "")}>
          {invoiceStatusLabel(invoice.status) ?? <NoValue />}
        </StatusPill>
      </td>
      <td className="px-4 py-3 text-muted-foreground">
        {invoiceRowDate(invoice) ?? <NoValue />}
      </td>
      <td className="py-3 pl-4 text-right">
        <InvoiceRowActions
          action={invoiceRowAction(invoice)}
          invoiceId={invoice.id}
          isDownloading={isDownloading}
          onDownload={onDownload}
        />
      </td>
    </tr>
  );
});
