import { formatDate } from "@/lib/date";
import { isJsonObject } from "@/lib/utils";

import type { CustomerInvoice } from "@/billing/contracts";
import { isPaidInvoice } from "@/settings/utils/invoice-row-action";
import { toTitle } from "@/settings/utils/subscription-status";

export type InvoiceStatusTone = "success" | "pending" | "danger" | "neutral";

/** The pill tone of a status. An unknown status is neutral. */
export function invoiceStatusTone(status: string): InvoiceStatusTone {
  const s = status.toLowerCase();
  if (s === "paid") return "success";
  if (s === "open" || s === "due") return "pending";
  if (
    s === "overdue" ||
    s === "uncollectible" ||
    s === "void" ||
    s === "failed"
  )
    return "danger";
  return "neutral";
}

/** The status as words ("Past due"), or null when there is none: unknown. */
export function invoiceStatusLabel(status?: string | null): string | null {
  return (status ? toTitle(status) : "") || null;
}

/**
 * Paid invoices show when they were paid, the others when they are due. Null
 * when that date is missing or unreadable: unknown, rendered as a dash.
 */
export function invoiceRowDate(invoice: CustomerInvoice): string | null {
  return (
    formatDate(isPaidInvoice(invoice) ? invoice.paidAt : invoice.dueAt) || null
  );
}

/** Accepts an array or an `{ items }` / `{ data }` envelope. */
export function toInvoiceArray(payload: unknown): CustomerInvoice[] {
  if (Array.isArray(payload)) return payload as CustomerInvoice[];
  if (isJsonObject(payload)) {
    if (Array.isArray(payload.items)) return payload.items as CustomerInvoice[];
    if (Array.isArray(payload.data)) return payload.data as CustomerInvoice[];
  }
  return [];
}

/** A stable key for a row: its id, else its number, else its position. */
export function invoiceKey(invoice: CustomerInvoice, index: number): string {
  return invoice.id || invoice.number || `invoice-${index}`;
}
