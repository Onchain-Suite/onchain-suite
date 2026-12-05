import { billingRequest, pickOrgId } from "./billing-http";
import type {
  BillingInvoice,
  BillingServiceOptions,
  CustomerInvoice,
  InvoiceDownloadResponse,
  InvoiceListResponse,
  ListInvoicesParams,
} from "./contracts";

export const billingInvoicesService = {
  /**
   * List invoices.
   */
  listInvoices(params?: ListInvoicesParams, options?: BillingServiceOptions) {
    return billingRequest<InvoiceListResponse>(
      { method: "GET", url: "/billing/invoices", params },
      options
    );
  },

  /**
   * Get single invoice details.
   */
  getInvoice(invoiceId: string, options?: BillingServiceOptions) {
    return billingRequest<BillingInvoice>(
      { method: "GET", url: `/billing/invoices/${invoiceId}` },
      options
    );
  },

  /**
   * Get signed download URL for a PDF invoice.
   */
  getInvoiceDownloadUrl(invoiceId: string, options?: BillingServiceOptions) {
    return billingRequest<InvoiceDownloadResponse>(
      { method: "GET", url: `/billing/invoices/${invoiceId}/download` },
      options
    );
  },

  /**
   * Customer-facing invoice list (`GET /billing/invoices`) - OWNER,
   * membership-checked. Returns {@link CustomerInvoice} rows with a hosted
   * `payUrl`. Tolerates an array or an `{ items }` / `{ data }` envelope.
   */
  getBillingInvoices(organizationId?: string, options?: BillingServiceOptions) {
    const orgId = organizationId ?? pickOrgId(options);
    return billingRequest<
      | CustomerInvoice[]
      | { items?: CustomerInvoice[]; data?: CustomerInvoice[] }
    >(
      {
        method: "GET",
        url: "/billing/invoices",
        params: orgId ? { organizationId: orgId } : undefined,
      },
      { orgId: orgId ?? undefined }
    );
  },
};
