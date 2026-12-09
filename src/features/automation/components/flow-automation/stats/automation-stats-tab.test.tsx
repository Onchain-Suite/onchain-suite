import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AutomationStatsTab } from "./automation-stats-tab";
import type { AutomationStats } from "@/automation/hooks/use-automation-stats";
import type { DayWindow } from "@/automation/utils/chart-window";
import {
  EMPTY_ENTRY_FILTERS,
  type EntryFilters,
} from "@/automation/utils/entry-filters";
import { EMPTY_FACETS, readEntryPage } from "@/automation/utils/entry-rows";
import { readStatsOverview } from "@/automation/utils/stats-overview";

const useEntryStats = vi.fn();
vi.mock("@/automation/hooks/use-entry-stats", () => ({
  useEntryStats: (...a: unknown[]) => useEntryStats(...a),
}));

// The real chart needs a measured box (jsdom has none) and is covered by
// performance-chart.test.tsx. This stand-in shows what the tab hands it and
// lets a test pick a window the way a drag on the chart would.
interface ChartStubProps {
  data: unknown[];
  selected: { from: string | null; to: string | null };
  onSelectWindow: (w: DayWindow) => void;
}
// The range picker reads the URL; it has its own tests.
vi.mock("@/automation/components/report-charts/chart-range-picker", () => ({
  ChartRangePicker: () => null,
}));
vi.mock("./performance-chart", () => ({
  PerformanceChart: (props: ChartStubProps) => (
    <div data-testid="chart" data-points={props.data.length}>
      <span data-testid="chart-selected">
        {String(props.selected.from)}|{String(props.selected.to)}
      </span>
      <button
        type="button"
        onClick={() =>
          props.onSelectWindow({
            from: "2026-12-02T00:00:00.000Z",
            to: "2026-12-04T00:00:00.000Z",
          })
        }
      >
        pick window
      </button>
    </div>
  ),
}));

const setEntryFilters = vi.fn();
const refetch = vi.fn();

interface Over {
  stats?: Partial<AutomationStats>;
  filters?: EntryFilters;
  lastTriggered?: string | null;
}

const entryStatsResult = (over: Record<string, unknown> = {}) => ({
  entries: readEntryPage({ items: [] }),
  facets: EMPTY_FACETS,
  isLoading: false,
  isFetching: false,
  isError: false,
  errorMessage: null,
  refetch,
  facetsUnavailable: false,
  ...over,
});

const stats = (over: Over = {}): AutomationStats =>
  ({
    statsOverview: readStatsOverview({ entries: 230, completionRate: 40 }),
    hasGoal: false,
    goalLabel: null,
    splitTitleById: {},
    chartData: [],
    pathRows: [],
    messageRows: [],
    isStatsLoading: false,
    automationId: "auto-1",
    enabled: true,
    entryFilters: over.filters ?? EMPTY_ENTRY_FILTERS,
    setEntryFilters,
    ...over.stats,
  }) as unknown as AutomationStats;

const renderTab = (over: Over = {}) =>
  render(
    <AutomationStatsTab
      stats={stats(over)}
      lastTriggered={over.lastTriggered}
    />
  );

const point = {
  date: "2026-12-01",
  entries: 1,
  completed: 0,
  conversions: 0,
  revenue: null,
};

describe("AutomationStatsTab", () => {
  beforeEach(() => {
    useEntryStats.mockReset();
    setEntryFilters.mockReset();
    refetch.mockReset();
    useEntryStats.mockReturnValue(entryStatsResult());
  });

  it("shows the headline cards, the email panel, the chart and the sections", async () => {
    renderTab();
    expect(screen.getByText("Entries · all time")).toBeInTheDocument();
    expect(screen.getByText("230")).toBeInTheDocument();
    expect(screen.getByText("40%")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Contacts by email type" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Performance over time" })
    ).toBeInTheDocument();
    // The chart is lazy-loaded, so it lands a tick after the rest.
    expect(await screen.findByTestId("chart")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Entries" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Messages in this flow" })
    ).toBeInTheDocument();
    expect(screen.getByText("Completed the flow")).toBeInTheDocument();
  });

  it("reads one page of entries for the automation with the URL filters", () => {
    const filters = {
      ...EMPTY_ENTRY_FILTERS,
      emailKinds: ["company" as const],
    };
    renderTab({ filters });
    expect(useEntryStats).toHaveBeenLastCalledWith({
      automationId: "auto-1",
      enabled: true,
      filters,
      page: 1,
    });
  });

  describe("unknown and zero figures", () => {
    it("shows the email panel as unknown, not 0, without email kinds", () => {
      renderTab();
      expect(screen.getByTestId("email-kind-company")).toHaveTextContent(
        "-No data"
      );
      expect(screen.getByTestId("email-kind-personal")).toHaveTextContent(
        "-No data"
      );
      expect(
        screen.getByText("Email types are unavailable right now.")
      ).toBeInTheDocument();
    });

    it("shows real email-kind counts, including a real 0", () => {
      renderTab({
        stats: {
          statsOverview: readStatsOverview({
            entries: 5,
            emailKinds: {
              company: 1200,
              personal: 0,
              disposable: 0,
              wallet_placeholder: 2,
              invalid: 0,
              unknown: 1,
              total: 1203,
            },
          }),
        },
      });
      expect(screen.getByTestId("email-kind-company")).toHaveTextContent(
        "1,200"
      );
      expect(screen.getByTestId("email-kind-personal")).toHaveTextContent(
        /^0$/
      );
    });

    it("shows Last triggered as - when it never fired", () => {
      renderTab({ lastTriggered: null });
      const card = screen.getByText("Last triggered")
        .parentElement as HTMLElement;
      expect(card).toHaveTextContent("Last triggered-");
    });

    it("shows a relative time for Last triggered when it has fired", () => {
      renderTab({
        lastTriggered: new Date(Date.now() - 3_600_000).toISOString(),
      });
      const card = screen.getByText("Last triggered")
        .parentElement as HTMLElement;
      expect(card).not.toHaveTextContent("Last triggered-");
    });

    it("renders a missing completion rate as unknown, not 0%", () => {
      renderTab({ stats: { statsOverview: readStatsOverview({}) } });
      const card = screen.getByText("Completed").parentElement;
      expect(card).toHaveTextContent("No data");
      expect(card).not.toHaveTextContent("0%");
    });

    it("keeps a real 0% completion rate as 0%", () => {
      renderTab({
        stats: {
          statsOverview: readStatsOverview({ entries: 10, completionRate: 0 }),
        },
      });
      expect(screen.getByText("Completed").parentElement).toHaveTextContent(
        "0%"
      );
    });
  });

  describe("goal card", () => {
    it("hides the goal card without a goal or conversions", () => {
      renderTab();
      expect(screen.queryByText("Goal reached")).toBeNull();
    });

    it("shows the goal card when the flow has a goal", () => {
      renderTab({ stats: { hasGoal: true, goalLabel: "passport completed" } });
      expect(screen.getByText("Goal: passport completed")).toBeInTheDocument();
    });

    it("shows the goal card when there are goal conversions even without a goal", () => {
      renderTab({
        stats: {
          statsOverview: readStatsOverview({ entries: 10, goalConversions: 3 }),
        },
      });
      expect(screen.getByText("Goal reached")).toBeInTheDocument();
    });
  });

  describe("date window", () => {
    it("passes the URL window to the chart", () => {
      renderTab({
        filters: {
          ...EMPTY_ENTRY_FILTERS,
          from: "2026-12-02T00:00:00.000Z",
          to: "2026-12-03T00:00:00.000Z",
        },
      });
      expect(screen.getByTestId("chart-selected")).toHaveTextContent(
        "2026-12-02T00:00:00.000Z|2026-12-03T00:00:00.000Z"
      );
    });

    it("merges a window picked on the chart into the existing filters", () => {
      const filters = {
        ...EMPTY_ENTRY_FILTERS,
        emailKinds: ["company" as const],
      };
      renderTab({ filters });
      fireEvent.click(screen.getByRole("button", { name: "pick window" }));
      expect(setEntryFilters).toHaveBeenCalledWith({
        ...filters,
        from: "2026-12-02T00:00:00.000Z",
        to: "2026-12-04T00:00:00.000Z",
      });
    });

    it("shows no window pill without a window", () => {
      renderTab();
      expect(screen.queryByRole("button", { name: /^Clear the / })).toBeNull();
    });

    it("clears only the window and keeps the other filters", () => {
      const filters: EntryFilters = {
        ...EMPTY_ENTRY_FILTERS,
        emailKinds: ["personal"],
        from: "2026-12-02T00:00:00.000Z",
        to: "2026-12-04T00:00:00.000Z",
      };
      renderTab({ filters });
      // The pill appears in the chart header and in the entries header.
      const [pillClear] = screen.getAllByRole("button", {
        name: /^Clear the .* window$/,
      });
      fireEvent.click(pillClear);
      expect(setEntryFilters).toHaveBeenCalledWith({
        ...filters,
        from: null,
        to: null,
      });
    });

    it("scopes the email panel to the window when facets are complete", () => {
      useEntryStats.mockReturnValue(
        entryStatsResult({
          facets: {
            ...EMPTY_FACETS,
            emailKindsComplete: true,
            emailKinds: {
              company: 4,
              personal: 6,
              disposable: 0,
              wallet_placeholder: 0,
              invalid: 0,
              unknown: 0,
            },
          },
        })
      );
      renderTab({
        filters: {
          ...EMPTY_ENTRY_FILTERS,
          from: "2026-12-02T00:00:00.000Z",
          to: "2026-12-03T00:00:00.000Z",
        },
      });
      expect(screen.getByTestId("email-kind-company")).toHaveTextContent("4");
      expect(
        screen.getByText(/Distinct contacts enrolled .*each counted once/)
      ).toBeInTheDocument();
    });

    it("keeps all-time email counts and says so when facets are incomplete", () => {
      renderTab({
        filters: {
          ...EMPTY_ENTRY_FILTERS,
          from: "2026-12-02T00:00:00.000Z",
          to: "2026-12-03T00:00:00.000Z",
        },
      });
      expect(
        screen.getByText(/All time: email types can't be narrowed to/)
      ).toBeInTheDocument();
    });
  });

  describe("entries", () => {
    it("shows the empty state", () => {
      renderTab();
      expect(screen.getByText("No entries yet")).toBeInTheDocument();
    });

    it("shows the loading state", () => {
      useEntryStats.mockReturnValue(entryStatsResult({ isLoading: true }));
      renderTab();
      expect(screen.getByText("Loading entries…")).toBeInTheDocument();
    });

    it("shows the error with its message and retries with the hook's refetch", () => {
      useEntryStats.mockReturnValue(
        entryStatsResult({ isError: true, errorMessage: "Bad filter" })
      );
      renderTab();
      expect(screen.getByText("Couldn't load entries")).toBeInTheDocument();
      expect(
        screen.getByText("Bad filter. Your filters are kept.")
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(refetch).toHaveBeenCalledTimes(1);
    });

    it("sends a toggled email-type chip to the filters", () => {
      renderTab();
      const group = screen.getByRole("group", { name: "Email type" });
      fireEvent.click(within(group).getAllByRole("button")[0]);
      expect(setEntryFilters).toHaveBeenCalledWith({
        ...EMPTY_ENTRY_FILTERS,
        emailKinds: ["company"],
      });
    });

    const paged = (page: number) =>
      entryStatsResult({
        entries: readEntryPage({
          items: [{ id: "e1", wallet: "0xabc" }],
          meta: { page, totalPages: 3, totalItems: 60 },
        }),
      });

    it("pages forward and back through useEntryStats", () => {
      useEntryStats.mockReturnValue(paged(1));
      const { rerender } = render(<AutomationStatsTab stats={stats()} />);
      expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(useEntryStats).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 })
      );
      useEntryStats.mockReturnValue(paged(2));
      rerender(<AutomationStatsTab stats={stats()} />);
      expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Previous" }));
      expect(useEntryStats).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1 })
      );
    });

    it("returns to page 1 when the filters change", () => {
      useEntryStats.mockReturnValue(paged(1));
      const { rerender } = render(<AutomationStatsTab stats={stats()} />);
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(useEntryStats).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 })
      );
      rerender(
        <AutomationStatsTab
          stats={stats({
            filters: { ...EMPTY_ENTRY_FILTERS, emailKinds: ["company"] },
          })}
        />
      );
      expect(useEntryStats).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1 })
      );
    });
  });

  describe("messages", () => {
    it("explains an empty message list", () => {
      renderTab();
      expect(
        screen.getByText("Add a Send Email or Send In-App step to see it here.")
      ).toBeInTheDocument();
    });
  });

  describe("loading banner", () => {
    it("shows while stats load and there is no chart or path data", () => {
      renderTab({ stats: { isStatsLoading: true } });
      expect(
        screen.getByText("Loading automation stats...")
      ).toBeInTheDocument();
    });

    it("hides once the chart has data", () => {
      renderTab({ stats: { isStatsLoading: true, chartData: [point] } });
      expect(screen.queryByText("Loading automation stats...")).toBeNull();
      expect(screen.getByTestId("chart")).toHaveAttribute("data-points", "1");
    });

    it("hides once path rows exist", () => {
      renderTab({
        stats: {
          isStatsLoading: true,
          pathRows: [
            { path: "A", entries: 1, conversions: 0, rate: 0, revenue: null },
          ],
        },
      });
      expect(screen.queryByText("Loading automation stats...")).toBeNull();
    });

    it("hides when stats are not loading", () => {
      renderTab();
      expect(screen.queryByText("Loading automation stats...")).toBeNull();
    });
  });
});
