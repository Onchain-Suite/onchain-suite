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
import type { ContractIndexView } from "@/audience/contracts";

const service = vi.hoisted(() => ({
  list: vi.fn(),
  stop: vi.fn(),
  resume: vi.fn(),
  retry: vi.fn(),
}));

vi.mock("@/audience/contract-index.service", () => ({
  contractIndexService: service,
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));

const view = (over: Partial<ContractIndexView> = {}): ContractIndexView => ({
  id: "idx_1",
  chain: "eth-mainnet",
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  label: "USDC",
  contractName: "FiatTokenProxy",
  phase: "backfilling",
  eventsIndexed: 10,
  events: [],
  startMode: "deployment",
  fromBlock: 1,
  scannedTo: 500,
  headBlock: 900,
  progress: 0.5,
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

/** A client whose list already holds `index`, as the Events tab's would. */
function setup(index: ContractIndexView) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(contractIndexKeys.indexes("org_1"), [index]);
  service.list.mockResolvedValue([index]);
  const wrap = (ui: React.ReactNode) =>
    render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return { client, wrap };
}

/** Holds a promise open so the optimistic state can be seen. */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function Cell({ client }: { client: QueryClient }) {
  const list =
    client.getQueryData<ContractIndexView[]>(
      contractIndexKeys.indexes("org_1")
    ) ?? [];
  return <ContractIndexCell index={list[0] ?? null} />;
}

describe("Indexing column actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("stops after a confirm, flips at once, and keeps the events", async () => {
    const index = view();
    const { client, wrap } = setup(index);
    const answer = deferred<ContractIndexView>();
    service.stop.mockReturnValue(answer.promise);
    const { rerender } = wrap(<Cell client={client} />);

    fireEvent.click(screen.getByRole("button", { name: "Stop indexing USDC" }));
    // Nothing is sent until the confirm.
    expect(service.stop).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText(/events already indexed stay/)
    ).toBeTruthy();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Stop indexing" })
    );

    await waitFor(() =>
      expect(service.stop).toHaveBeenCalledWith("idx_1", "org_1")
    );
    await waitFor(() =>
      expect(
        client.getQueryData<ContractIndexView[]>(
          contractIndexKeys.indexes("org_1")
        )?.[0].phase
      ).toBe("stopped")
    );
    rerender(
      <QueryClientProvider client={client}>
        <Cell client={client} />
      </QueryClientProvider>
    );
    expect(screen.getByText("Stopped")).toBeInTheDocument();
    expect(screen.getByText("10 events")).toBeInTheDocument();
    answer.resolve({ ...index, phase: "stopped" });
  });

  it("rolls the optimistic stop back when the server refuses", async () => {
    const index = view();
    const { client, wrap } = setup(index);
    service.stop.mockRejectedValue(
      Object.assign(new Error("busy"), { code: "INDEX_BUSY", status: 409 })
    );
    wrap(<Cell client={client} />);

    fireEvent.click(screen.getByRole("button", { name: "Stop indexing USDC" }));
    fireEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Stop indexing",
      })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This index is busy writing. Try again in a moment."
    );
    expect(
      client.getQueryData<ContractIndexView[]>(
        contractIndexKeys.indexes("org_1")
      )?.[0].phase
    ).toBe("backfilling");
  });

  it("resumes a stopped index", async () => {
    const index = view({ phase: "stopped" });
    const { client, wrap } = setup(index);
    service.resume.mockResolvedValue({ ...index, phase: "backfilling" });
    wrap(<Cell client={client} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Resume indexing USDC" })
    );
    await waitFor(() =>
      expect(service.resume).toHaveBeenCalledWith("idx_1", "org_1")
    );
  });

  it("shows why a failed index failed and retries it", async () => {
    const index = view({
      phase: "failed",
      attempt: 3,
      retryCount: 2,
      lastError: "No timestamp for block 12 on eth-mainnet",
    });
    const { client, wrap } = setup(index);
    service.retry.mockResolvedValue({ ...index, phase: "backfilling" });
    wrap(<Cell client={client} />);

    expect(
      screen.getByText("No timestamp for block 12 on eth-mainnet")
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Retry indexing USDC" })
    );
    await waitFor(() =>
      expect(service.retry).toHaveBeenCalledWith("idx_1", "org_1")
    );
  });

  it("says when the automatic retry runs", () => {
    const at = new Date(Date.now() + 5 * 60_000);
    const index = view({
      attempt: 2,
      retryCount: 1,
      nextRetryAt: at.toISOString(),
    });
    const { client, wrap } = setup(index);
    wrap(<Cell client={client} />);
    expect(
      screen.getByText(/^Retrying \(attempt 2 of 3\) at /)
    ).toBeInTheDocument();
  });
});

describe("Add contract success view", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows a failed index in a destructive alert with a Retry button", async () => {
    const index = view({
      phase: "failed",
      lastError: "The node refused a one-block window on eth-mainnet",
    });
    const { wrap } = setup(index);
    service.retry.mockResolvedValue({ ...index, phase: "backfilling" });
    wrap(<ContractIndexStatus orgId="org_1" created={index} />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Indexing failed");
    expect(alert).toHaveTextContent(
      "The node refused a one-block window on eth-mainnet"
    );
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    await waitFor(() =>
      expect(service.retry).toHaveBeenCalledWith("idx_1", "org_1")
    );
  });

  it("shows the scheduled retry with its attempt, and a Stop", async () => {
    const index = view({
      attempt: 2,
      retryCount: 1,
      nextRetryAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      lastError: "No timestamp for block 12 on eth-mainnet",
    });
    const { wrap } = setup(index);
    wrap(<ContractIndexStatus orgId="org_1" created={index} />);

    const notice = await screen.findByRole("alert");
    expect(notice).toHaveTextContent(/Retrying \(attempt 2 of 3\) at /);
    expect(notice).toHaveTextContent("No timestamp for block 12");
    expect(
      screen.getByRole("button", { name: "Stop indexing USDC" })
    ).toBeInTheDocument();
  });
});
