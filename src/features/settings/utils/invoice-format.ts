import { isJsonObject } from "@/lib/utils";

import type { CustomerInvoice } from "@/billing/contracts";
import { isPaidInvoice } from "@/settings/utils/invoice-row-action";

export type InvoiceStatusTone = "success" | "pending" | "danger" | "neutral";

const DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** "Dec 12, 2026", or "-" for a missing or unreadable date. */
export function formatInvoiceDate(iso?: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return DATE.format(date);
}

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

/** The status with its first letter capitalised, or "-" when there is none. */
export function invoiceStatusLabel(status?: string | null): string {
  return status ? status.charAt(0).toUpperCase() + status.slice(1) : "-";
}

/** Paid invoices show when they were paid, the others when they are due. */
export function invoiceRowDate(invoice: CustomerInvoice): string {
  return formatInvoiceDate(
    isPaidInvoice(invoice) ? invoice.paidAt : invoice.dueAt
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
