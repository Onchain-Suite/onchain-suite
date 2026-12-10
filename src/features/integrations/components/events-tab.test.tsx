import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EventsTab } from "./events-tab";

vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("@/lib/api-client", () => ({
  apiClient: {
    get: vi.fn(async (url: string) => ({
      data: url.endsWith("/supported-chains")
        ? {
            chains: [
              { slug: "base-mainnet", label: "Base" },
              { slug: "eth-mainnet", label: "Ethereum" },
            ],
          }
        : {
            contractAddresses: [
              {
                address: "0x1f9840a85d5af5bf1d1762f925bdaddc4201f984",
                chain: "base-mainnet",
                label: "Acme Packs",
              },
              {
                address: "0x7a250d5630b4cf539739df2c5dacb4c659f2488d",
                chain: "eth-mainnet",
              },
            ],
          },
    })),
  },
}));
vi.mock("../events.service", () => ({
  eventsService: {
    catalog: vi.fn(async () => ({
      windowDays: 30,
      events: [
        { event: "signed_up", count: 1200 },
        { event: "deposit_completed", count: 34 },
      ],
    })),
  },
}));
vi.mock("@/audience/contract-index.service", () => ({
  contractIndexService: {
    list: vi.fn(async () => [
      {
        id: "idx_1",
        chain: "base-mainnet",
        address: "0x1F9840a85d5aF5bf1D1762F925BDADdC4201F984",
        label: null,
        contractName: "AcmePacks",
        phase: "backfilling",
        eventsIndexed: 1234,
        events: [],
        progress: 0.42,
      },
    ]),
  },
}));
vi.mock("@/audience/components/import-contracts-dialog", () => ({
  ImportContractsDialog: ({ open }: { open: boolean }) =>
    open ? <div role="dialog">Add a contract</div> : null,
}));

const renderTab = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <EventsTab />
    </QueryClientProvider>
  );

describe("EventsTab", () => {
  it("says how current each source is before any list is opened", async () => {
    renderTab();

    // One real index (backfilling) and one holders-only contract: only the
    // index counts, and it is not live yet.
    expect(await screen.findByText("1 indexed")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Reading past blocks, live once caught up. 1 contract tracked for holders only"
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Waiting")).toBeInTheDocument();
    // The catalog is read up front, so this is right without opening its view.
    expect(await screen.findByText("2 events arriving")).toBeInTheDocument();
    expect(screen.getByText("1,234 in the last 30 days")).toBeInTheDocument();
  });

  it("opens on the contracts, with each chain by its name", async () => {
    renderTab();

    expect(await screen.findByText("Acme Packs")).toBeInTheDocument();
    expect(await screen.findByText("Base")).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Indexed contracts · 2" })
    ).toHaveAttribute("aria-checked", "true");
  });

  it("shows each contract's indexing status beside it", async () => {
    renderTab();

    expect(await screen.findByText("Backfilling")).toBeInTheDocument();
    expect(screen.getByText("1,234 events · 42%")).toBeInTheDocument();
    expect(screen.getByText("Holders only")).toBeInTheDocument();
    // A running index can be stopped from its row; holders-only rows cannot.
    expect(
      screen.getByRole("button", { name: "Stop indexing AcmePacks" })
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /^Stop indexing/ })
    ).toHaveLength(1);
  });

  it("switches to product events in the same space", async () => {
    renderTab();

    fireEvent.click(
      await screen.findByRole("radio", { name: "Product events · 2" })
    );

    expect(screen.getByText("signed_up")).toBeInTheDocument();
    expect(screen.getByText("1,200")).toBeInTheDocument();
    expect(screen.queryByText("Acme Packs")).toBeNull();
  });

  it("adds a contract from the contracts view", async () => {
    renderTab();

    fireEvent.click(
      await screen.findByRole("button", { name: /Add contract/ })
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Add a contract");
  });
});
