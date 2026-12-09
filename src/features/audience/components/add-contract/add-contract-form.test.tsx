import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ImportContractsDialog } from "../import-contracts-dialog";

const USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const TRANSFER =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const APPROVAL =
  "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925";

const service = vi.hoisted(() => ({
  chains: vi.fn(async () => [
    { slug: "eth-mainnet", label: "Ethereum", testnet: false, chainId: 1 },
    { slug: "base-mainnet", label: "Base", testnet: false, chainId: 8453 },
  ]),
  lookup: vi.fn(),
  parseAbi: vi.fn(),
  list: vi.fn(async () => []),
  create: vi.fn(),
  stop: vi.fn(),
}));

vi.mock("@/audience/contract-index.service", () => ({
  contractIndexService: service,
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));

const event = (name: string, topic0: string) => ({
  name,
  signature: `${name}(address,address,uint256)`,
  topic0,
  inputs: [
    { name: "from", type: "address", indexed: true },
    { name: "to", type: "address", indexed: true },
    { name: "value", type: "uint256", indexed: false },
  ],
  actor: "to",
});

const renderDialog = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ImportContractsDialog open onOpenChange={() => undefined} />
    </QueryClientProvider>
  );

describe("Add contract", () => {
  beforeEach(() => vi.clearAllMocks());

  it("looks the address up, lets events be chosen, and shows the index once started", async () => {
    service.lookup.mockResolvedValue({
      chain: "eth-mainnet",
      chainLabel: "Ethereum",
      chainId: 1,
      address: USDC,
      name: "FiatTokenProxy",
      verified: true,
      source: "proxy-implementation",
      proxy: {
        implementation: "0x43506849D7C04F9138D1A2050bbF3A0c054402dd",
        detectedBy: "eip1967",
      },
      compilerVersion: "v0.6.12+commit.27d51765",
      deployment: { blockNumber: 6082465, txHash: null },
      events: [event("Transfer", TRANSFER), event("Approval", APPROVAL)],
    });
    service.create.mockImplementation(async (input: { topics: string[] }) => ({
      id: "idx_1",
      chain: "eth-mainnet",
      address: USDC,
      label: null,
      contractName: "FiatTokenProxy",
      phase: "pending",
      eventsIndexed: 0,
      events: input.topics.map((t) => ({
        name: "Transfer",
        signature: "",
        topic0: t,
        count: 0,
      })),
      startMode: "deployment",
      fromBlock: 6082465,
      scannedTo: null,
      headBlock: null,
      progress: null,
      lastEventAt: null,
      lastSliceAt: null,
      error: null,
      attempt: 1,
      maxAttempts: 3,
      retryCount: 0,
      nextRetryAt: null,
      backoffUntil: null,
      lastError: null,
      createdAt: "2026-12-09T00:00:00Z",
    }));

    renderDialog();
    fireEvent.change(await screen.findByLabelText("Contract address"), {
      target: { value: USDC.toLowerCase() },
    });

    expect(await screen.findByText("FiatTokenProxy")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(
      screen.getByText("Deployed at block 6,082,465.")
    ).toBeInTheDocument();
    expect(service.lookup).toHaveBeenCalledWith(
      "eth-mainnet",
      USDC,
      expect.anything(),
      "org_1"
    );

    // Both events start chosen; drop Approval.
    fireEvent.click(screen.getByRole("checkbox", { name: /Approval/ }));
    fireEvent.click(screen.getByRole("button", { name: "Index 1 event" }));

    await waitFor(() =>
      expect(service.create).toHaveBeenCalledWith(
        expect.objectContaining({
          chain: "eth-mainnet",
          address: USDC,
          topics: [TRANSFER],
          startMode: "deployment",
          // The Label field showed the contract name as its placeholder and
          // was left alone: that name is the label, not null.
          label: "FiatTokenProxy",
        }),
        "org_1"
      )
    );
    expect(await screen.findByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("0 events indexed")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Stop indexing FiatTokenProxy" })
    ).toBeInTheDocument();
  });

  it("sends a typed label over the contract name", async () => {
    service.lookup.mockResolvedValue({
      chain: "eth-mainnet",
      chainLabel: "Ethereum",
      chainId: 1,
      address: USDC,
      name: "FiatTokenProxy",
      verified: true,
      source: "sourcify",
      proxy: null,
      compilerVersion: null,
      deployment: { blockNumber: 6082465, txHash: null },
      events: [event("Transfer", TRANSFER)],
    });
    service.create.mockRejectedValue(new Error("stop here"));

    renderDialog();
    fireEvent.change(await screen.findByLabelText("Contract address"), {
      target: { value: USDC },
    });
    const label = await screen.findByPlaceholderText("FiatTokenProxy");
    fireEvent.change(label, { target: { value: "  Treasury USDC " } });
    fireEvent.click(screen.getByRole("button", { name: "Index 1 event" }));

    await waitFor(() =>
      expect(service.create).toHaveBeenCalledWith(
        expect.objectContaining({ label: "Treasury USDC" }),
        "org_1"
      )
    );
  });

  it("offers the paste box for an unverified contract", async () => {
    service.lookup.mockRejectedValue(
      Object.assign(new Error("We could not find a verified ABI."), {
        status: 404,
        code: "ABI_NOT_FOUND",
      })
    );

    renderDialog();
    fireEvent.change(await screen.findByLabelText("Contract address"), {
      target: { value: USDC },
    });

    expect(await screen.findByText("Not verified")).toBeInTheDocument();
    expect(screen.getByLabelText("Contract ABI")).toBeInTheDocument();
  });

  it("flags a mistyped checksum without looking it up", async () => {
    renderDialog();
    fireEvent.change(await screen.findByLabelText("Contract address"), {
      target: { value: "0x833589FCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    });
    expect(await screen.findByText(/checksum/)).toBeInTheDocument();
    expect(service.lookup).not.toHaveBeenCalled();
  });
});
