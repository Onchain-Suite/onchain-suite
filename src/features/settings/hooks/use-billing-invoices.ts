"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { usePagination } from "@/hooks/client/use-pagination";
import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { billingQueries, billingService } from "@/billing";
import { INVOICES_PER_PAGE } from "@/settings/constants/invoices";
import { toInvoiceArray } from "@/settings/utils/invoice-format";

/**
 * The customer invoice list, one page of it at a time, and the receipt
 * download. `downloadingId` is the row whose receipt is being fetched, so its
 * button can show a pending state and cannot be double-clicked.
 */
export function useBillingInvoices() {
  const query = useQuery({
    ...billingQueries.customerInvoices(),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });

  const invoices = useMemo(() => toInvoiceArray(query.data), [query.data]);
  const pager = usePagination(invoices, INVOICES_PER_PAGE);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const download = useStableCallback(async (invoiceId: string) => {
    if (downloadingId) return;
    setDownloadingId(invoiceId);
    try {
      const { url } = await billingService.getInvoiceDownloadUrl(invoiceId);
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      // The signed URL couldn't be minted (expired session, storage blip). The
      // row stays put; the user can retry.
    } finally {
      setDownloadingId(null);
    }
  });

  return {
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    isEmpty: invoices.length === 0,
    pager,
    downloadingId,
    download,
  };
}
