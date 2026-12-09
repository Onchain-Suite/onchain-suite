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

import { localDashboardsApi } from "../dashboards.service";
import { useDashboardDialogs } from "../stores/dashboard-dialogs.store";
import { AnalyticsDashboard } from "./analytics-dashboard";

/*
 * Characterization of the analytics page: written against the code before the
 * file-budget refactor and kept green through it. The cards that fetch numbers
 * are stubbed; everything else (dialogs, local dashboard storage, routing,
 * the period picker) is real.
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

vi.mock("../analytics.service", () => ({
  analyticsService: { getDashboardOverview: vi.fn().mockResolvedValue(null) },
}));

vi.mock("../components/builtin-tab", () => ({
  BuiltInCards: ({ tab }: { tab: string }) => (
    <div data-testid="builtin">{tab}</div>
  ),
}));

interface StubCardProps {
  title: string;
  onEdit?: () => void;
}
vi.mock("../components/metric-card", () => ({
  MetricCard: ({ title, onEdit }: StubCardProps) => (
    <button type="button" onClick={onEdit}>
      card: {title}
    </button>
  ),
  MetricBody: () => <div data-testid="preview" />,
}));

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

beforeEach(() => {
  window.localStorage.clear();
  useDashboardDialogs.getState().reset();
  nav.push.mockReset();
  nav.replace.mockReset();
  nav.search = "";
  workspace.mode = "live";
  urlUpdates = [];
});

describe("AnalyticsDashboard", () => {
  it("opens the gallery on the index, with the default dashboards", async () => {
    renderPage("all");
    await expectHeading("Analytics");
    expect(
      screen.getByText(/2 default dashboards\. Make your own/)
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "Growth" })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Period")).not.toBeInTheDocument();
  });

  it("shows a built-in tab under its default dashboard's name", async () => {
    renderPage("overview");
    await expectHeading("Growth");
    expect(await screen.findByTestId("builtin")).toHaveTextContent("overview");
    expect(screen.getByRole("link", { name: "Engagement" })).toHaveAttribute(
      "href",
      "/analytics/engagement"
    );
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
    const list = await localDashboardsApi.list();
    expect(list.some((d) => d.name === "Launch week")).toBe(true);
  });

  it("adds, edits and removes a chart on a custom dashboard", async () => {
    const mine = await localDashboardsApi.create({ name: "Team" });
    renderPage(mine.id);
    await expectHeading("Team");

    fireEvent.click(await screen.findByRole("button", { name: /Add a chart/ }));
    let dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("New chart")).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText("Chart title"), {
      target: { value: "My reach" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save to dashboard" })
    );
    const card = await screen.findByRole("button", { name: "card: My reach" });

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

  it("renames a custom dashboard, starting from its name", async () => {
    const mine = await localDashboardsApi.create({ name: "Team" });
    renderPage(mine.id);
    fireEvent.click(await screen.findByRole("button", { name: "Rename" }));
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByLabelText("Dashboard name");
    expect(input).toHaveValue("Team");
    fireEvent.change(input, { target: { value: "Ops" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Rename" }));
    await expectHeading("Ops");
  });

  it("deletes the open dashboard and returns to the index", async () => {
    const mine = await localDashboardsApi.create({ name: "Team" });
    renderPage(mine.id);
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Delete “Team”?")).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Delete dashboard" })
    );
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/analytics/all")
    );
    expect(await localDashboardsApi.list()).not.toContainEqual(
      expect.objectContaining({ id: mine.id })
    );
  });

  it("opens the publish dialog with the dashboard's name", async () => {
    renderPage("overview");
    fireEvent.click(await screen.findByRole("button", { name: /Publish/ }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByLabelText("Name on the public page")
    ).toHaveValue("Overview");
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
});
