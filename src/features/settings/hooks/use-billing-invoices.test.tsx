import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useBillingInvoices } from "./use-billing-invoices";

const service = vi.hoisted(() => ({
  getBillingInvoices: vi.fn(),
  getInvoiceDownloadUrl: vi.fn(),
}));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

const open = vi.fn();

function setup() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useBillingInvoices(), { wrapper });
}

const rows = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `i${i}`, number: `N${i}` }));

beforeEach(() => {
  open.mockClear();
  service.getBillingInvoices.mockReset();
  service.getInvoiceDownloadUrl.mockReset();
  vi.stubGlobal("open", open);
});

describe("useBillingInvoices", () => {
  it("pages the invoices five at a time", async () => {
    service.getBillingInvoices.mockResolvedValue(rows(7));
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isEmpty).toBe(false);
    expect(result.current.pager.items).toHaveLength(5);
    expect(result.current.pager.total).toBe(7);
  });

  it("reads an items envelope", async () => {
    service.getBillingInvoices.mockResolvedValue({ items: rows(2) });
    const { result } = setup();
    await waitFor(() => expect(result.current.pager.total).toBe(2));
  });

  it("is empty for an empty, malformed or missing list", async () => {
    service.getBillingInvoices.mockResolvedValue("junk");
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.isError).toBe(false);
  });

  it("reports a failed read", async () => {
    service.getBillingInvoices.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it("opens the receipt in a new tab and clears the pending row", async () => {
    service.getBillingInvoices.mockResolvedValue(rows(1));
    service.getInvoiceDownloadUrl.mockResolvedValue({
      url: "https://r.test/1",
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.isEmpty).toBe(false));
    await act(() => result.current.download("i0"));
    expect(open).toHaveBeenCalledWith(
      "https://r.test/1",
      "_blank",
      "noopener,noreferrer"
    );
    expect(result.current.downloadingId).toBeNull();
  });

  it("opens nothing when the link has no url", async () => {
    service.getBillingInvoices.mockResolvedValue(rows(1));
    service.getInvoiceDownloadUrl.mockResolvedValue({});
    const { result } = setup();
    await waitFor(() => expect(result.current.isEmpty).toBe(false));
    await act(() => result.current.download("i0"));
    expect(open).not.toHaveBeenCalled();
    expect(result.current.downloadingId).toBeNull();
  });

  it("swallows a failed download and lets the user retry", async () => {
    service.getBillingInvoices.mockResolvedValue(rows(1));
    service.getInvoiceDownloadUrl.mockRejectedValueOnce(new Error("expired"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isEmpty).toBe(false));
    await act(() => result.current.download("i0"));
    expect(result.current.downloadingId).toBeNull();
    service.getInvoiceDownloadUrl.mockResolvedValueOnce({
      url: "https://r.test/1",
    });
    await act(() => result.current.download("i0"));
    expect(open).toHaveBeenCalledTimes(1);
  });
});
