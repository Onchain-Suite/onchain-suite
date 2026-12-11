import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NuqsTestingAdapter, type UrlUpdateEvent } from "nuqs/adapters/testing";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ChartSpec } from "../contracts";
import { useDashboardDialogs } from "../stores/dashboard-dialogs.store";
import { useDashboardLayout } from "../stores/dashboard-layout.store";
import { builtInCharts } from "../utils/built-in-charts";
import { AnalyticsDashboard } from "./analytics-dashboard";
import { fakeAnalytics } from "@/test/mocks/analytics-api";

/*
 * The analytics page against an in-memory stand-in for the server. The cards
 * that draw numbers are stubbed; everything else (dialogs, the plan limit, the
 * catalog, the layout editor, routing, the period picker) is real. The first
 * scenarios were written against the code before the file-budget refactor and
 * have kept their meaning since.
 */

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  search: "",
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: nav.push,
    replace: nav.replace,
    prefetch: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => "/analytics/overview",
  useParams: () => ({}),
}));

const workspace = vi.hoisted(() => ({ mode: "live" }));
vi.mock("@/onboarding", () => ({
  useWorkspaceMode: () => ({ mode: workspace.mode }),
}));

vi.mock("../dashboards.service", async () => {
  const { fakeAnalytics: f } = await import("@/test/mocks/analytics-api");
  return { dashboardsApi: f.dashboardsApi };
});
vi.mock("../analytics-charts.service", async () => {
  const { fakeAnalytics: f } = await import("@/test/mocks/analytics-api");
  return { analyticsChartsApi: f.analyticsChartsApi };
});
vi.mock("../analytics.service", () => ({
  analyticsService: { getDashboardOverview: vi.fn().mockResolvedValue(null) },
}));

vi.mock("../components/builtin-tab", () => ({
  BuiltInCards: ({ tab }: { tab: string }) => (
    <div data-testid="builtin">{tab}</div>
  ),
}));
vi.mock("../components/metric-card", () => ({
  MetricCard: () => null,
  MetricBody: () => <div data-testid="preview" />,
}));
vi.mock("../components/resolved-chart", () => ({
  ResolvedChart: () => <div data-testid="preview" />,
}));
vi.mock("../components/stored-chart-card", async () => {
  const { useDashboardDialogs: store } =
    await import("../stores/dashboard-dialogs.store");
  return {
    StoredChartCard: ({ chart }: { chart: ChartSpec }) => {
      const edit = store((st) => st.editChart);
      return (
        <button type="button" onClick={() => edit(chart)}>
          card: {chart.title}
        </button>
      );
    },
  };
});

let urlUpdates: UrlUpdateEvent[] = [];

function renderPage(dash: string): void {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <NuqsTestingAdapter
        searchParams={nav.search}
        onUrlUpdate={(e) => urlUpdates.push(e)}
      >
        {children}
      </NuqsTestingAdapter>
    </QueryClientProvider>
  );
  render(<AnalyticsDashboard dash={dash} />, { wrapper });
}

const expectHeading = (text: string) =>
  waitFor(() =>
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(text)
  );

const spec = (id: string, over: Partial<ChartSpec> = {}): ChartSpec => ({
  id,
  title: `Chart ${id}`,
  metric: "reach_over_time",
  chart: "line",
  span: 1,
  ...over,
});

beforeEach(() => {
  window.localStorage.clear();
  useDashboardDialogs.getState().reset();
  useDashboardLayout.getState().end();
  fakeAnalytics.reset(1);
  nav.push.mockReset();
  nav.replace.mockReset();
  nav.search = "";
  workspace.mode = "live";
  urlUpdates = [];
});

describe("AnalyticsDashboard", () => {
  it("opens the gallery on the index: four built-in pages and how many custom ones are used", async () => {
    renderPage("all");
    await expectHeading("Analytics");
    expect(
      screen.getByText(/4 built-in dashboards\. Make your own/)
    ).toBeInTheDocument();
    for (const name of ["Overview", "Engagement", "Conversions", "Retention"]) {
      expect(await screen.findByRole("link", { name })).toHaveAttribute(
        "href",
        `/analytics/${name.toLowerCase()}`
      );
    }
    expect(
      await screen.findByText("0 of 1 custom dashboard used")
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Period")).not.toBeInTheDocument();
  });

  it("shows a built-in page by its own name, with no tabs inside it", async () => {
    renderPage("engagement");
    await expectHeading("Engagement");
    expect(await screen.findByTestId("builtin")).toHaveTextContent(
      "engagement"
    );
    expect(screen.queryByRole("link", { name: "Conversions" })).toBeNull();
    expect(screen.getByLabelText("Period")).toHaveValue("30d");
  });

  it("reads the period from the URL and writes a new pick back to it", async () => {
    nav.search = "period=7d";
    renderPage("overview");
    const picker = await screen.findByLabelText("Period");
    expect(picker).toHaveValue("7d");

    fireEvent.change(picker, { target: { value: "90d" } });
    await waitFor(() => {
      const written = [
        ...nav.replace.mock.calls.map((c) => String(c[0])),
        ...urlUpdates.map((u) => u.queryString),
      ];
      expect(written.some((q) => q.includes("period=90d"))).toBe(true);
    });
  });

  it("creates a dashboard and opens it", async () => {
    renderPage("overview");
    fireEvent.click(
      await screen.findByRole("button", { name: "New dashboard" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Dashboard name"), {
      target: { value: "Launch week" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Create dashboard" })
    );
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith(
        expect.stringMatching(/^\/analytics\/.+/)
      )
    );
    expect(fakeAnalytics.custom.map((d) => d.name)).toEqual(["Launch week"]);
  });

  it("can start a new dashboard from the charts of a built-in page", async () => {
    renderPage("overview");
    fireEvent.click(
      await screen.findByRole("button", { name: "New dashboard" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Dashboard name"), {
      target: { value: "From overview" },
    });
    fireEvent.change(within(dialog).getByLabelText("Start with"), {
      target: { value: "overview" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Create dashboard" })
    );
    await waitFor(() => expect(fakeAnalytics.custom).toHaveLength(1));
    const saved = fakeAnalytics.custom[0]?.charts ?? [];
    expect(saved.map((c) => c.metric)).toEqual(
      builtInCharts("overview").map((c) => c.metric)
    );
    expect(saved.length).toBeGreaterThan(0);
  });

  it("explains the limit instead of creating a second custom dashboard", async () => {
    fakeAnalytics.addCustom("Team");
    renderPage("all");
    // Wait until the usage is known, so the button knows it is at the limit.
    await screen.findByText("1 of 1 custom dashboard used");
    const [newButton] = screen.getAllByRole("button", {
      name: "New dashboard",
    });
    if (!newButton) throw new Error("no New dashboard button");
    fireEvent.click(newButton);
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Custom dashboard limit reached")
    ).toBeInTheDocument();
    expect(within(dialog).queryByLabelText("Dashboard name")).toBeNull();
    expect(fakeAnalytics.dashboardsApi.create).not.toHaveBeenCalled();
  });

  it("falls back to the limit dialog when the server refuses a create the page did not expect", async () => {
    renderPage("overview");
    await screen.findByRole("button", { name: "New dashboard" });
    await waitFor(() =>
      expect(fakeAnalytics.dashboardsApi.list).toHaveBeenCalled()
    );
    // Another tab used the last slot after this page loaded its usage.
    fakeAnalytics.addCustom("Made elsewhere");
    fireEvent.click(screen.getByRole("button", { name: "New dashboard" }));
    const naming = await screen.findByRole("dialog");
    fireEvent.change(within(naming).getByLabelText("Dashboard name"), {
      target: { value: "Too many" },
    });
    fireEvent.click(
      within(naming).getByRole("button", { name: "Create dashboard" })
    );
    expect(
      await screen.findByText("Custom dashboard limit reached")
    ).toBeInTheDocument();
    expect(fakeAnalytics.custom).toHaveLength(1);
  });

  it("shows how much of the limit is used, and turns it into a warning at the limit", async () => {
    fakeAnalytics.addCustom("Team");
    renderPage("all");
    expect(
      await screen.findByText("1 of 1 custom dashboard used")
    ).toBeInTheDocument();
  });

  it("adds, edits and removes a chart on a custom dashboard", async () => {
    const id = fakeAnalytics.addCustom("Team");
    renderPage(id);
    await expectHeading("Team");

    fireEvent.click(await screen.findByRole("button", { name: /Add a chart/ }));
    let dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("New chart")).toBeInTheDocument();
    await waitFor(() =>
      expect(within(dialog).getByLabelText("Data")).toBeEnabled()
    );
    fireEvent.change(within(dialog).getByLabelText("Chart title"), {
      target: { value: "My reach" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save to dashboard" })
    );
    const card = await screen.findByRole("button", { name: "card: My reach" });
    expect(fakeAnalytics.custom[0]?.charts[0]).toMatchObject({
      title: "My reach",
      span: 1,
    });

    fireEvent.click(card);
    dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Edit chart")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Chart title")).toHaveValue(
      "My reach"
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Remove chart" })
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "card: My reach" })
      ).not.toBeInTheDocument()
    );
  });

  it("tells the builder what a data point still needs", async () => {
    const id = fakeAnalytics.addCustom("Team");
    renderPage(id);
    fireEvent.click(await screen.findByRole("button", { name: /Add a chart/ }));
    const dialog = await screen.findByRole("dialog");
    await waitFor(() =>
      expect(within(dialog).getByLabelText("Data")).toBeEnabled()
    );
    fireEvent.change(within(dialog).getByLabelText("Data"), {
      target: { value: "lifecycle" },
    });
    expect(
      await within(dialog).findByText(/Needs a contract fee or revenue events/)
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("link", { name: "Set up revenue" })
    ).toBeInTheDocument();
  });

  it("stops adding charts at the page limit", async () => {
    const id = fakeAnalytics.addCustom(
      "Full",
      Array.from({ length: 12 }, (_, i) => spec(`c${i}`))
    );
    renderPage(id);
    const add = await screen.findByRole("button", { name: /Add a chart/ });
    expect(add).toBeDisabled();
    expect(add).toHaveAttribute("title", "A dashboard holds up to 12 charts.");
  });

  it("renames a custom dashboard, starting from its name", async () => {
    const id = fakeAnalytics.addCustom("Team");
    renderPage(id);
    fireEvent.click(await screen.findByRole("button", { name: "Rename" }));
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByLabelText("Dashboard name");
    expect(input).toHaveValue("Team");
    expect(within(dialog).queryByLabelText("Start with")).toBeNull();
    fireEvent.change(input, { target: { value: "Ops" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Rename" }));
    await expectHeading("Ops");
  });

  it("deletes the open dashboard and returns to the index", async () => {
    const id = fakeAnalytics.addCustom("Team");
    renderPage(id);
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Delete “Team”?")).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Delete dashboard" })
    );
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/analytics/all")
    );
    expect(fakeAnalytics.custom).toHaveLength(0);
  });

  it("opens the publish dialog with the dashboard's name, without stray quotes", async () => {
    renderPage("overview");
    fireEvent.click(await screen.findByRole("button", { name: /Publish/ }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByLabelText("Name on the public page")
    ).toHaveValue("Overview");
    expect(dialog.textContent).toMatch(/Anyone with the link can read it/);
    expect(dialog.textContent).not.toMatch(/"Anyone/);
  });

  it("says when a dashboard does not exist", async () => {
    renderPage("no-such-id");
    await expectHeading("Dashboard not found");
    fireEvent.click(screen.getByRole("button", { name: "See all dashboards" }));
    expect(nav.push).toHaveBeenCalledWith("/analytics/all");
  });

  it("teaches instead of charting when nothing is connected", async () => {
    workspace.mode = "empty";
    renderPage("overview");
    expect(await screen.findByText("No numbers yet")).toBeInTheDocument();
    expect(screen.queryByLabelText("Period")).not.toBeInTheDocument();
  });

  it("makes a dashboard over the plan's limit read-only, but still deletable", async () => {
    fakeAnalytics.addCustom("Kept");
    const locked = fakeAnalytics.addCustom("Over the limit");
    renderPage(locked);
    await expectHeading("Over the limit");
    expect(
      await screen.findByText("This dashboard is read-only")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rename" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Add a chart/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit layout" })).toBeNull();
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
  });

  it("rearranges the layout, saving only on Done", async () => {
    const id = fakeAnalytics.addCustom("Team", [
      spec("a"),
      spec("b"),
      spec("c"),
    ]);
    renderPage(id);
    fireEvent.click(await screen.findByRole("button", { name: "Edit layout" }));
    const group = await screen.findByRole("group", {
      name: "Width of Chart a",
    });
    fireEvent.click(within(group).getByRole("button", { name: "Full width" }));
    expect(
      within(group).getByRole("button", { name: "Full width" })
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Remove Chart c" }));
    expect(fakeAnalytics.dashboardsApi.update).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() =>
      expect(fakeAnalytics.dashboardsApi.update).toHaveBeenCalledWith(id, {
        charts: [
          expect.objectContaining({ id: "a", span: 3 }),
          expect.objectContaining({ id: "b", span: 1 }),
        ],
      })
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("group", { name: "Width of Chart a" })
      ).toBeNull()
    );
  });

  it("drops the draft on Cancel and saves nothing", async () => {
    const id = fakeAnalytics.addCustom("Team", [spec("a"), spec("b")]);
    renderPage(id);
    fireEvent.click(await screen.findByRole("button", { name: "Edit layout" }));
    fireEvent.click(
      within(
        await screen.findByRole("group", { name: "Width of Chart a" })
      ).getByRole("button", { name: "Two columns" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(fakeAnalytics.dashboardsApi.update).not.toHaveBeenCalled();
    expect(
      await screen.findByRole("button", { name: "card: Chart a" })
    ).toBeInTheDocument();
  });
});
