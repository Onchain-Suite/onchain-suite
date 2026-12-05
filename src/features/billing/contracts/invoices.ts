import type { InvoiceStatus } from "./billing-records";

export interface BillingInvoice {
  id: string;
  number?: string;
  status?: InvoiceStatus;
  amount?: number | string;
  currency?: string;
  issuedAt?: string;
  dueAt?: string;
  hostedInvoiceUrl?: string;
  pdfUrl?: string;
  [key: string]: unknown;
}

export interface InvoiceListResponse {
  items?: BillingInvoice[];
  data?: BillingInvoice[];
  page?: number;
  limit?: number;
  total?: number;
  [key: string]: unknown;
}

export interface InvoiceDownloadResponse {
  url?: string;
  [key: string]: unknown;
}

export interface ListInvoicesParams {
  page?: number;
  limit?: number;
  status?: InvoiceStatus;
}
