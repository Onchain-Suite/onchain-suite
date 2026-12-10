import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ContractIndexCell } from "./contract-index-cell";
import { ContractIndexStatus } from "./contract-index-status";
import { contractIndexKeys } from "@/audience/contract-index.queries";
import type {
  ContractIndexDeleteResult,
  ContractIndexView,
} from "@/audience/contracts";
import { projectSettingsQueries } from "@/settings";

const service = vi.hoisted(() => ({
  list: vi.fn(),
  stop: vi.fn(),
  resume: vi.fn(),
  retry: vi.fn(),
  remove: vi.fn(),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/audience/contract-index.service", () => ({
  contractIndexService: service,
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("sonner", () => ({ toast }));

const KEY = contractIndexKeys.indexes("org_1");

const view = (over: Partial<ContractIndexView> = {}): ContractIndexView => ({
  id: "idx_1",
  chain: "eth-mainnet",
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  label: "USDC",
  contractName: "FiatTokenProxy",
  phase: "live",
  eventsIndexed: 1240,
  events: [],
  startMode: "deployment",
  fromBlock: 1,
  scannedTo: 900,
  headBlock: 900,
  progress: 1,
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
  ...over,
});

function setup(index: ContractIndexView) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(KEY, [index]);
  service.list.mockResolvedValue([index]);
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrap = (ui: React.ReactNode) =>
    render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return { client, wrap, invalidate };
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const cached = (client: QueryClient) =>
  client.getQueryData<ContractIndexView[]>(KEY);

/** Open Remove and confirm it. */
async function confirmRemove() {
  fireEvent.click(
    screen.getByRole("button", { name: "Remove USDC and delete its events" })
  );
  const dialog = await screen.findByRole("alertdialog");
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Delete index and events" })
  );
}

describe("Remove on the Indexing column", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is apart from Stop: its own button and a destructive, permanent confirm", async () => {
    const { wrap } = setup(view());
    wrap(<ContractIndexCell index={view()} />);

    const stop = screen.getByRole("button", { name: "Stop indexing USDC" });
    const remove = screen.getByRole("button", {
      name: "Remove USDC and delete its events",
    });
    expect(stop).toHaveTextContent("Stop");
    expect(remove).toHaveTextContent("Remove");
    expect(remove.className).toContain("text-destructive");

    fireEvent.click(remove);
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Remove USDC permanently?");
    expect(dialog).toHaveTextContent("1,240 indexed events");
    expect(dialog).toHaveTextContent("cannot be undone");
    expect(dialog).toHaveTextContent("use Stop instead");
    // Nothing is sent until the confirm.
    expect(service.remove).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Keep it" }));
    expect(service.remove).not.toHaveBeenCalled();
  });

  it("the Stop confirm says the events stay, and points at Remove", async () => {
    const { wrap } = setup(view());
    wrap(<ContractIndexCell index={view()} />);
    fireEvent.click(screen.getByRole("button", { name: "Stop indexing USDC" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("events already indexed stay");
    expect(dialog).toHaveTextContent("use Remove");
  });

  it("removes the row at once, then re-reads indexes, settings and lift", async () => {
    const { client, wrap, invalidate } = setup(view());
    const answer = deferred<ContractIndexDeleteResult>();
    service.remove.mockReturnValue(answer.promise);
    wrap(<ContractIndexCell index={view()} />);

    await confirmRemove();

    await waitFor(() =>
      expect(service.remove).toHaveBeenCalledWith("idx_1", "org_1")
    );
    await waitFor(() => expect(cached(client)).toEqual([]));

    answer.resolve({ deleted: true, eventsDeleted: 1240, pending: false });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Removed USDC and its 1,240 indexed events."
      )
    );
    const keys = invalidate.mock.calls.map((c) => c[0]?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([
        KEY,
        projectSettingsQueries.detail("org_1").queryKey,
        ["campaigns", "lift"],
      ])
    );
  });

  it("puts the row back and says why when the server refuses", async () => {
    const { client, wrap } = setup(view());
    service.remove.mockRejectedValue(
      Object.assign(new Error("busy"), { code: "INDEX_BUSY", status: 409 })
    );
    wrap(<ContractIndexCell index={view()} />);

    await confirmRemove();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "This index is busy writing. Try removing it again in a moment."
      )
    );
    expect(cached(client)?.map((i) => i.id)).toEqual(["idx_1"]);
  });

  it("treats a 404 as already removed: no rollback, no error", async () => {
    const { client, wrap } = setup(view());
    service.remove.mockRejectedValue(
      Object.assign(new Error("Contract index not found"), { status: 404 })
    );
    wrap(<ContractIndexCell index={view()} />);

    await confirmRemove();

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Removed USDC.")
    );
    expect(toast.error).not.toHaveBeenCalled();
    expect(cached(client)).toEqual([]);
  });

  it("can remove an index that hit its event cap, which has no other action", async () => {
    const capped = view({
      phase: "failed",
      error: "EVENT_CAP_REACHED: stopped after 250,000 events",
    });
    const { wrap } = setup(capped);
    wrap(<ContractIndexCell index={capped} />);
    expect(
      screen.queryByRole("button", { name: /Retry indexing/ })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove USDC and delete its events" })
    ).toBeInTheDocument();
  });
});

describe("Remove in the Add contract success view", () => {
  beforeEach(() => vi.clearAllMocks());

  it("says what was deleted once removed", async () => {
    const index = view();
    const { wrap } = setup(index);
    service.remove.mockResolvedValue({
      deleted: true,
      eventsDeleted: 1240,
      pending: true,
    });
    wrap(<ContractIndexStatus orgId="org_1" created={index} />);

    await confirmRemove();

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Removed USDC. Its 1,240 indexed events are being deleted."
    );
    expect(
      screen.queryByRole("button", { name: /Stop indexing/ })
    ).not.toBeInTheDocument();
  });
});
