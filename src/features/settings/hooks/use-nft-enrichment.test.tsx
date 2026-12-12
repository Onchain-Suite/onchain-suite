import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useNftEnrichment } from "./use-nft-enrichment";
import { intelligenceService } from "@/intelligence";

const org = vi.hoisted(() => ({ id: "org-1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: org.id }),
}));
const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));

const get = vi.spyOn(intelligenceService, "getNftEnrichment");
const set = vi.spyOn(intelligenceService, "setNftEnrichment");
const detect = vi.spyOn(intelligenceService, "autoDetectNftEnrichment");

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useNftEnrichment(), { wrapper });
}

describe("useNftEnrichment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org-1";
    get.mockResolvedValue({ includeNfts: true });
  });

  afterEach(() => {
    get.mockReset();
    set.mockReset();
    detect.mockReset();
  });

  it("is busy and reads as off while the setting loads", () => {
    const { result } = setup();
    expect(result.current.busy).toBe(true);
    expect(result.current.enabled).toBe(false);
  });

  it("stays busy (switch locked) when the setting fails to load", async () => {
    get.mockRejectedValue(new Error("boom"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.busy).toBe(true);
  });

  it("reflects an explicit on, and an explicit off", async () => {
    const on = setup();
    await waitFor(() => expect(on.result.current.enabled).toBe(true));
    expect(on.result.current.busy).toBe(false);
    expect(on.result.current.statusText).toMatch(/^On for this/);

    get.mockResolvedValue({ includeNfts: false });
    const off = setup();
    await waitFor(() =>
      expect(off.result.current.statusText).toMatch(/^Off for this/)
    );
    expect(off.result.current.enabled).toBe(false);
  });

  it("follows the platform default for null, which is not enabled", async () => {
    get.mockResolvedValue({ includeNfts: null });
    const { result } = setup();
    await waitFor(() =>
      expect(result.current.statusText).toBe("Following the platform default.")
    );
    expect(result.current.enabled).toBe(false);
  });

  it("does not fetch without an organization", () => {
    org.id = null;
    const { result } = setup();
    expect(get).not.toHaveBeenCalled();
    expect(result.current.hasOrg).toBe(false);
  });

  it("flips the setting and toasts the outcome", async () => {
    set.mockResolvedValue({ includeNfts: false });
    const { result } = setup();
    await waitFor(() => expect(result.current.enabled).toBe(true));
    act(() => result.current.setEnabled(false));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "NFT enrichment off - halves the on-chain cost per wallet."
      )
    );
    expect(set).toHaveBeenCalledWith(false, "org-1");
  });

  it("toasts the error, or a fallback, when the switch fails", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.enabled).toBe(true));
    set.mockRejectedValueOnce(new Error("Plan does not allow it"));
    act(() => result.current.setEnabled(true));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Plan does not allow it")
    );
    set.mockRejectedValueOnce("x");
    act(() => result.current.setEnabled(true));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't update NFT enrichment")
    );
  });

  it("auto-detects and toasts info when nothing was found", async () => {
    detect.mockResolvedValue({
      contractsScanned: 0,
      nftStandardFound: null,
      includeNfts: null,
      changed: false,
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.busy).toBe(false));
    act(() => result.current.autoDetect());
    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        "Scanned 0 contracts - no ERC-1155/721 (vault) token found."
      )
    );
    expect(detect).toHaveBeenCalledWith("org-1");
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("toasts the error, or a fallback, when the scan fails", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.busy).toBe(false));
    detect.mockRejectedValueOnce(new Error("Scan failed"));
    act(() => result.current.autoDetect());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Scan failed")
    );
    detect.mockRejectedValueOnce(42);
    act(() => result.current.autoDetect());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't scan contracts")
    );
  });
});
