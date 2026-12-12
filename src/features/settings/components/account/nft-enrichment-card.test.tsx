import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NftEnrichmentCard } from "./nft-enrichment-card";
import { intelligenceKeys, intelligenceService } from "@/intelligence";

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

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <NftEnrichmentCard />
    </QueryClientProvider>
  );
  return { client, invalidate };
}

const toggle = () =>
  screen.getByRole("switch", { name: "Toggle NFT enrichment" });
const detectButton = () =>
  screen.getByRole("button", { name: /^Auto-detect$|^Scanning…$/ });

describe("NftEnrichmentCard", () => {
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

  it("reads the setting for the selected organization", async () => {
    renderCard();

    await waitFor(() => expect(toggle()).toBeChecked());
    expect(get).toHaveBeenCalledWith("org-1");
    expect(
      screen.getByText(/On for this organization - NFT\/vault holdings/)
    ).toBeInTheDocument();
  });

  it("shows off for an organization that opted out", async () => {
    get.mockResolvedValue({ includeNfts: false });
    renderCard();

    expect(
      await screen.findByText(/Off for this organization - NFT\/vault/)
    ).toBeInTheDocument();
    expect(toggle()).not.toBeChecked();
  });

  it("says it follows the platform default when nothing is set", async () => {
    get.mockResolvedValue({ includeNfts: null });
    renderCard();

    expect(
      await screen.findByText(/Following the platform default\./)
    ).toBeInTheDocument();
    expect(toggle()).not.toBeChecked();
  });

  it("locks the switch while the setting loads", () => {
    get.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(toggle()).toBeDisabled();
    expect(toggle()).not.toBeChecked();
    expect(detectButton()).toBeEnabled();
  });

  it("does not fetch and locks both controls with no organization", () => {
    org.id = null;
    renderCard();

    expect(get).not.toHaveBeenCalled();
    expect(toggle()).toBeDisabled();
    expect(detectButton()).toBeDisabled();
  });

  // Changed on purpose (was: "shows the load error with the switch usable
  // when the setting fails to load"): with the setting unknown the switch
  // would show Off next to the error, so it is locked until a read succeeds.
  it("shows the load error with the switch locked when the setting fails to load", async () => {
    get.mockRejectedValue(new Error("boom"));
    renderCard();

    expect(
      await screen.findByText("Couldn't load the NFT enrichment setting.")
    ).toBeInTheDocument();
    expect(screen.queryByText(/Off for this organization/)).toBeNull();
    expect(toggle()).toBeDisabled();
  });

  it("Retry reads the setting again", async () => {
    get.mockRejectedValueOnce(new Error("boom"));
    get.mockResolvedValue({ includeNfts: true });
    renderCard();
    await screen.findByText("Couldn't load the NFT enrichment setting.");

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(toggle()).toBeChecked());
    expect(get).toHaveBeenCalledTimes(2);
    expect(
      screen.getByText(/On for this organization - NFT\/vault/)
    ).toBeInTheDocument();
  });

  it("does not claim Off while the setting loads", () => {
    get.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(screen.queryByText(/Off for this organization/)).toBeNull();
  });

  it("shows no data, not Off, with no organization", () => {
    org.id = null;
    renderCard();

    expect(screen.queryByText(/Off for this organization/)).toBeNull();
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("turns it off, refetches the setting and toasts the saving", async () => {
    set.mockResolvedValue({ includeNfts: false });
    const { invalidate } = renderCard();
    await waitFor(() => expect(toggle()).toBeChecked());
    get.mockResolvedValue({ includeNfts: false });

    fireEvent.click(toggle());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "NFT enrichment off - halves the on-chain cost per wallet."
      )
    );
    expect(set).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledWith(false, "org-1");
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: intelligenceKeys.nftEnrichment("org-1"),
    });
    await waitFor(() => expect(toggle()).not.toBeChecked());
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("turns it on from the platform default", async () => {
    get.mockResolvedValue({ includeNfts: null });
    set.mockResolvedValue({ includeNfts: true });
    renderCard();
    await screen.findByText(/Following the platform default\./);
    get.mockResolvedValue({ includeNfts: true });

    fireEvent.click(toggle());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "NFT enrichment on - vault/NFT holdings will be captured."
      )
    );
    expect(set).toHaveBeenCalledWith(true, "org-1");
    await waitFor(() => expect(toggle()).toBeChecked());
  });

  it("locks the switch while the change is in flight", async () => {
    let finish: (v: { includeNfts: boolean }) => void = () => undefined;
    set.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    await waitFor(() => expect(toggle()).toBeChecked());

    fireEvent.click(toggle());
    await waitFor(() => expect(toggle()).toBeDisabled());

    finish({ includeNfts: false });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("toasts the error and leaves the cache alone when the change is rejected", async () => {
    set.mockRejectedValue(new Error("Plan does not allow it"));
    const { invalidate } = renderCard();
    await waitFor(() => expect(toggle()).toBeChecked());

    fireEvent.click(toggle());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Plan does not allow it")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(get).toHaveBeenCalledTimes(1);
    expect(toggle()).toBeChecked();
    expect(toggle()).toBeEnabled();
  });

  it("uses a generic toast when the change is rejected without an Error", async () => {
    set.mockRejectedValue("nope");
    renderCard();
    await waitFor(() => expect(toggle()).toBeChecked());

    fireEvent.click(toggle());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't update NFT enrichment")
    );
  });

  describe("auto-detect", () => {
    it("scans the organization's contracts and says what it enabled", async () => {
      get.mockResolvedValue({ includeNfts: false });
      detect.mockResolvedValue({
        contractsScanned: 4,
        nftStandardFound: "erc1155",
        includeNfts: true,
        changed: true,
      });
      const { invalidate } = renderCard();
      await screen.findByText(/Off for this organization/);

      fireEvent.click(detectButton());

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          "Found a ERC1155 contract - NFT enrichment enabled."
        )
      );
      expect(detect).toHaveBeenCalledTimes(1);
      expect(detect).toHaveBeenCalledWith("org-1");
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: intelligenceKeys.nftEnrichment("org-1"),
      });
      expect(get).toHaveBeenCalledTimes(2);
    });

    it("never prints undefined when it enabled NFTs without naming a standard", async () => {
      detect.mockResolvedValue({
        contractsScanned: 2,
        nftStandardFound: null,
        includeNfts: true,
        changed: true,
      });
      renderCard();
      await waitFor(() => expect(toggle()).toBeChecked());

      fireEvent.click(detectButton());

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          "Found a contract - NFT enrichment enabled."
        )
      );
    });

    it("says the existing setting was kept when a token is found but nothing changed", async () => {
      detect.mockResolvedValue({
        contractsScanned: 2,
        nftStandardFound: "erc721",
        includeNfts: true,
        changed: false,
      });
      renderCard();
      await waitFor(() => expect(toggle()).toBeChecked());

      fireEvent.click(detectButton());

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          "Found a ERC721 contract; your existing setting was kept."
        )
      );
      expect(toast.info).not.toHaveBeenCalled();
    });

    it.each([
      [1, "Scanned 1 contract - no ERC-1155/721 (vault) token found."],
      [3, "Scanned 3 contracts - no ERC-1155/721 (vault) token found."],
      [0, "Scanned 0 contracts - no ERC-1155/721 (vault) token found."],
    ])(
      "reports %s scanned contract(s) when no token is found",
      async (n, msg) => {
        detect.mockResolvedValue({
          contractsScanned: n,
          nftStandardFound: null,
          includeNfts: null,
          changed: false,
        });
        renderCard();
        await waitFor(() => expect(toggle()).toBeChecked());

        fireEvent.click(detectButton());

        await waitFor(() => expect(toast.info).toHaveBeenCalledWith(msg));
        expect(toast.success).not.toHaveBeenCalled();
      }
    );

    it("shows Scanning and disables the button while the scan runs", async () => {
      let finish: (v: unknown) => void = () => undefined;
      detect.mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }) as never
      );
      renderCard();
      await waitFor(() => expect(toggle()).toBeChecked());

      fireEvent.click(detectButton());

      expect(
        await screen.findByRole("button", { name: "Scanning…" })
      ).toBeDisabled();

      finish({
        contractsScanned: 0,
        nftStandardFound: null,
        includeNfts: null,
        changed: false,
      });
      await waitFor(() => expect(toast.info).toHaveBeenCalled());
    });

    it("toasts the error and leaves the cache alone when the scan is rejected", async () => {
      detect.mockRejectedValue(new Error("Scan failed"));
      const { invalidate } = renderCard();
      await waitFor(() => expect(toggle()).toBeChecked());

      fireEvent.click(detectButton());

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Scan failed")
      );
      expect(invalidate).not.toHaveBeenCalled();
      expect(get).toHaveBeenCalledTimes(1);
      expect(detectButton()).toBeEnabled();
    });

    it("uses a generic toast when the scan is rejected without an Error", async () => {
      detect.mockRejectedValue(null);
      renderCard();
      await waitFor(() => expect(toggle()).toBeChecked());

      fireEvent.click(detectButton());

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Couldn't scan contracts")
      );
    });
  });
});
