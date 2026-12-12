import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UsageCostBreakdown } from "./usage-cost-breakdown";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/lib/utils");
  return { ...actual, getSelectedOrganizationId: () => org.id };
});
const service = vi.hoisted(() => ({ getPricedUsage: vi.fn() }));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

const line = (over: Record<string, unknown> = {}) => ({
  meter: "messages",
  label: "Email sends",
  used: 12_345,
  unit: "emails",
  unitCostUsd: 0.5,
  costUsd: 6172.5,
  ...over,
});

const priced = (over: Record<string, unknown> = {}) => ({
  organizationId: "org1",
  plan: { key: "growth", label: "Growth" },
  period: "Dec 2026",
  lines: [line()],
  enrichment: {
    walletsEnriched: 1_500,
    estCreditsUsed: 10,
    estCostUsd: 3.456,
    note: "Billed inside on-chain data.",
  },
  usageCostUsd: 6172.5,
  planPriceUsd: 99,
  totalUsd: 6271.5,
  ...over,
});

function renderBreakdown() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <UsageCostBreakdown />
    </QueryClientProvider>
  );
}

/** The row whose first cell reads `label`. */
const rowOf = (label: string) => {
  const cell = screen.getByRole("cell", { name: label });
  return within(cell.closest("tr") as HTMLElement);
};

describe("UsageCostBreakdown", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org1";
  });

  it("shows a loading note while the cost is being fetched", () => {
    service.getPricedUsage.mockReturnValue(new Promise(() => {}));
    renderBreakdown();
    expect(screen.getByText("Loading cost breakdown…")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("asks for the selected workspace's priced usage", async () => {
    service.getPricedUsage.mockResolvedValue(priced());
    renderBreakdown();
    await screen.findByRole("table");
    expect(service.getPricedUsage).toHaveBeenCalledTimes(1);
    expect(service.getPricedUsage).toHaveBeenCalledWith("org1", {
      orgId: "org1",
    });
  });

  it("renders the heading, the period and the table headers", async () => {
    service.getPricedUsage.mockResolvedValue(priced());
    renderBreakdown();
    await screen.findByRole("table");
    expect(
      screen.getByRole("heading", { name: "This period’s cost" })
    ).toBeTruthy();
    expect(screen.getByText("Dec 2026")).toBeTruthy();
    for (const name of ["Item", "Used", "Rate", "Cost"]) {
      expect(screen.getByRole("columnheader", { name })).toBeTruthy();
    }
  });

  it("prices the plan base, each meter line and the total with the shared formatter", async () => {
    service.getPricedUsage.mockResolvedValue(priced());
    renderBreakdown();
    await screen.findByRole("table");

    const plan = rowOf("Growth plan");
    expect(plan.getByText("base")).toBeTruthy();
    expect(plan.getByText("$99.00")).toBeTruthy();

    const email = rowOf("Email sends");
    expect(email.getByText("12,345")).toBeTruthy();
    expect(email.getByText("emails")).toBeTruthy();
    expect(email.getByText("$0.50/email")).toBeTruthy();
    expect(email.getByText("$6,172.50")).toBeTruthy();

    const total = screen.getByRole("cell", { name: "Total this period" });
    expect(
      within(total.closest("tr") as HTMLElement).getByText("$6,271.50")
    ).toBeTruthy();
  });

  it("strips only a trailing s from the unit in the rate", async () => {
    service.getPricedUsage.mockResolvedValue(
      priced({
        lines: [
          line({ meter: "a", label: "Plural", unit: "credits" }),
          line({ meter: "b", label: "Singular", unit: "wallet" }),
          line({ meter: "c", label: "Ends in ss", unit: "pass" }),
        ],
      })
    );
    renderBreakdown();
    await screen.findByRole("table");
    expect(rowOf("Plural").getByText("$0.50/credit")).toBeTruthy();
    expect(rowOf("Singular").getByText("$0.50/wallet")).toBeTruthy();
    expect(rowOf("Ends in ss").getByText("$0.50/pas")).toBeTruthy();
  });

  it("keeps a real zero usage and zero cost as zero, not as unknown", async () => {
    service.getPricedUsage.mockResolvedValue(
      priced({
        lines: [line({ used: 0, costUsd: 0, label: "Idle" })],
        totalUsd: 0,
        planPriceUsd: 0,
      })
    );
    renderBreakdown();
    await screen.findByRole("table");
    const idle = rowOf("Idle");
    expect(idle.getByText("0")).toBeTruthy();
    expect(idle.getByText("$0.00")).toBeTruthy();
    expect(idle.queryByText("-")).toBeNull();
    expect(rowOf("Growth plan").getByText("$0.00")).toBeTruthy();
    expect(rowOf("Total this period").getByText("$0.00")).toBeTruthy();
  });

  it("renders missing amounts as a dash, never as 0 or $0", async () => {
    service.getPricedUsage.mockResolvedValue(
      priced({
        lines: [
          line({
            label: "Unknown",
            used: undefined,
            unitCostUsd: null,
            costUsd: undefined,
          }),
        ],
        planPriceUsd: undefined,
        totalUsd: null,
      })
    );
    renderBreakdown();
    await screen.findByRole("table");
    const unknown = rowOf("Unknown");
    // Used, rate and cost are all unknown.
    expect(unknown.getAllByText("-")).toHaveLength(2);
    expect(unknown.getByText("-/email")).toBeTruthy();
    expect(unknown.queryByText("0")).toBeNull();
    expect(unknown.queryByText("$0.00")).toBeNull();
    // Plan base and total: the "Used" cell of the plan row is a dash too.
    expect(rowOf("Growth plan").getAllByText("-")).toHaveLength(2);
    expect(rowOf("Total this period").getByText("-")).toBeTruthy();
  });

  it("rounds to cents and shows a sub-cent cost as less than a cent", async () => {
    service.getPricedUsage.mockResolvedValue(
      priced({
        lines: [
          line({ label: "Up", costUsd: 1.005, unitCostUsd: 0.004 }),
          line({ meter: "b", label: "Down", costUsd: 2.004, unitCostUsd: 0.5 }),
        ],
        totalUsd: 0.004,
      })
    );
    renderBreakdown();
    await screen.findByRole("table");
    expect(rowOf("Up").getByText("$1.01")).toBeTruthy();
    expect(rowOf("Up").getByText("<$0.01/email")).toBeTruthy();
    expect(rowOf("Down").getByText("$2.00")).toBeTruthy();
    expect(rowOf("Total this period").getByText("<$0.01")).toBeTruthy();
  });

  it("lists every priced line in the order the API sent them", async () => {
    service.getPricedUsage.mockResolvedValue(
      priced({
        lines: [
          line({ meter: "z", label: "Zeta" }),
          line({ meter: "a", label: "Alpha" }),
        ],
      })
    );
    renderBreakdown();
    await screen.findByRole("table");
    const names = screen
      .getAllByRole("row")
      .map((r) => within(r).queryAllByRole("cell")[0]?.textContent);
    expect(names).toEqual([
      undefined,
      "Growth plan",
      "Zeta",
      "Alpha",
      "Total this period",
    ]);
  });

  it("shows only the plan base and the total when there are no meter lines", async () => {
    service.getPricedUsage.mockResolvedValue(priced({ lines: [] }));
    renderBreakdown();
    await screen.findByRole("table");
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByRole("cell", { name: "Growth plan" })).toBeTruthy();
  });

  it("shows the wallet enrichment note, counted and priced, outside the table", async () => {
    service.getPricedUsage.mockResolvedValue(priced());
    renderBreakdown();
    await screen.findByRole("table");
    const count = screen.getByText("1,500");
    const note = count.parentElement as HTMLElement;
    expect(note.textContent).toBe(
      "1,500 wallets enriched (~$3.46 of the On-chain data line). Billed inside on-chain data."
    );
    expect(screen.getByRole("table").contains(note)).toBe(false);
  });

  it("does not add the enrichment estimate to the total", async () => {
    service.getPricedUsage.mockResolvedValue(priced());
    renderBreakdown();
    await screen.findByRole("table");
    expect(rowOf("Total this period").getByText("$6,271.50")).toBeTruthy();
    expect(screen.queryByText("$6,274.96")).toBeNull();
  });

  it("omits the enrichment note when the API sends none", async () => {
    service.getPricedUsage.mockResolvedValue(priced({ enrichment: undefined }));
    renderBreakdown();
    await screen.findByRole("table");
    expect(screen.queryByText(/wallets enriched/)).toBeNull();
  });

  it("keeps a real zero wallets-enriched count as 0", async () => {
    service.getPricedUsage.mockResolvedValue(
      priced({
        enrichment: {
          walletsEnriched: 0,
          estCreditsUsed: 0,
          estCostUsd: 0,
          note: "None yet.",
        },
      })
    );
    renderBreakdown();
    await screen.findByRole("table");
    const count = screen.getByText("0", { selector: "span.font-medium" });
    expect((count.parentElement as HTMLElement).textContent).toBe(
      "0 wallets enriched (~$0.00 of the On-chain data line). None yet."
    );
  });

  it("shows an unknown enrichment count and estimate as dashes", async () => {
    service.getPricedUsage.mockResolvedValue(
      priced({
        enrichment: {
          walletsEnriched: undefined,
          estCreditsUsed: 0,
          estCostUsd: undefined,
          note: "n/a",
        },
      })
    );
    renderBreakdown();
    await screen.findByRole("table");
    expect(
      screen.getByText(/wallets enriched \(~-/, { exact: false })
    ).toBeTruthy();
  });

  it("falls back when the request fails", async () => {
    service.getPricedUsage.mockRejectedValue(new Error("boom"));
    renderBreakdown();
    expect(
      await screen.findByText("Couldn’t load the cost breakdown.")
    ).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText("Loading cost breakdown…")).toBeNull();
    expect(screen.queryByText("Dec 2026")).toBeNull();
  });

  it("falls back, without throwing, when the payload has no plan", async () => {
    service.getPricedUsage.mockResolvedValue({ lines: [], totalUsd: 5 });
    renderBreakdown();
    expect(
      await screen.findByText("Couldn’t load the cost breakdown.")
    ).toBeTruthy();
    expect(screen.queryByText("$5.00")).toBeNull();
  });

  it("falls back, without throwing, when the payload has no lines array", async () => {
    service.getPricedUsage.mockResolvedValue({
      plan: { key: "growth", label: "Growth" },
      period: "Dec 2026",
      totalUsd: 5,
    });
    renderBreakdown();
    expect(
      await screen.findByText("Couldn’t load the cost breakdown.")
    ).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("makes no request and says it could not load when no workspace is selected", async () => {
    org.id = null;
    renderBreakdown();
    expect(
      await screen.findByText("Couldn’t load the cost breakdown.")
    ).toBeTruthy();
    await waitFor(() => {
      expect(service.getPricedUsage).not.toHaveBeenCalled();
    });
  });
});
