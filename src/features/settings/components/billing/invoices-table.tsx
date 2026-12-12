import { ListPager } from "@/components/common/list-pager";

import type { Pagination } from "@/hooks/client/use-pagination";

import { InvoiceRow } from "./invoice-row";
import type { CustomerInvoice } from "@/billing/contracts";
import { invoiceKey } from "@/settings/utils/invoice-format";

export interface InvoicesTableProps {
  pager: Pagination<CustomerInvoice>;
  downloadingId: string | null;
  onDownload: (invoiceId: string) => void;
}

/** One page of invoices, with its pager. */
export function InvoicesTable({
  pager,
  downloadingId,
  onDownload,
}: InvoicesTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="py-2 pr-4 font-medium">Invoice</th>
            <th className="px-4 py-2 text-right font-medium">Amount</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 font-medium">Date</th>
            <th className="w-px py-2" aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {pager.items.map((invoice, index) => (
            <InvoiceRow
              key={invoiceKey(invoice, index)}
              invoice={invoice}
              isDownloading={downloadingId === invoice.id}
              onDownload={onDownload}
            />
          ))}
        </tbody>
      </table>
      <ListPager pagination={pager} label="invoices" />
    </div>
  );
}
