import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  AutomationReport,
  AutomationReportRow,
  AutomationReportTotals,
} from "../automation-report.service";
import AutomationStatsView from "./automation-stats-view";

const buildReport = vi.fn();
const fetchSeries = vi.fn();
const fetchDomains = vi.fn();
vi.mock("../automation-report.service", () => ({
  buildAutomationReport: (...a: unknown[]) => buildReport(...a),
  fetchAutomationTimeSeries: (...a: unknown[]) => fetchSeries(...a),
  fetchEmailDomainSummary: (...a: unknown[]) => fetchDomains(...a),
}));

const orgContext = vi.fn();
vi.mock("@/layout/components/org-switcher-context", () => ({
  useOrgSwitcherContextOptional: () => orgContext(),
}));

const totals = (over: Partial<AutomationReportTotals> = {}) =>
  ({
    captured: 1234,
    delivered: 500,
    opened: 200,
    clicked: 50,
    openRate: 40,
    clickRate: 10,
    completionRate: 62.5,
    activeCount: 2,
    totalCount: 3,
    runningPercent: 66.7,
    entriesLast30d: 77,
    optInEmailsSent: 5,
    emailKinds: null,
    ...over,
  }) as AutomationReportTotals;

const row = (over: Partial<AutomationReportRow> = {}): AutomationReportRow => ({
  id: "a1",
  name: "Welcome flow",
  status: "active",
  captured: 10,
  optInEmailsSent: 0,
  completionRate: 25,
  delivered: 8,
  opened: 4,
  clicked: 1,
  openRate: 50,
  clickRate: 12.5,
  statsAvailable: true,
  ...over,
});

const report = (
  over: Partial<AutomationReport> = {},
  t: Partial<AutomationReportTotals> = {}
): AutomationReport => ({
  rows: [row()],
  totals: totals(t),
  automationsTruncated: false,
  ...over,
});

const domains = {
  totalContacts: 900,
  withEmail: 700,
  companyDomain: 300,
  consumerDomain: 400,
};

const renderView = () =>
  render(
    <NuqsTestingAdapter>
      <QueryClientProvider client={new QueryClient()}>
        <AutomationStatsView />
      </QueryClientProvider>
    </NuqsTestingAdapter>
  );

const labelP = (label: string) =>
  screen.getAllByText(label).find((el) => el.tagName === "P") as HTMLElement;
/** The big figure next to a tile or meter label. */
const figure = (label: string) =>
  (labelP(label).parentElement as HTMLElement).querySelectorAll("p")[1];
const tileOf = (label: string) => labelP(label).parentElement as HTMLElement;

const loaded = async () => {
  renderView();
  await screen.findByRole("heading", {
    name: "Enrolments by automation",
    level: 2,
  });
};

describe("AutomationStatsView", () => {
  beforeEach(() => {
    buildReport.mockReset();
    fetchSeries.mockReset();
    fetchDomains.mockReset();
    orgContext.mockReset();
    orgContext.mockReturnValue({ confirmedActiveOrgId: "org1" });
    buildReport.mockResolvedValue(report());
    fetchSeries.mockResolvedValue([
      { date: "2026-10-26", entries: 3, delivered: 2 },
    ]);
    fetchDomains.mockResolvedValue(domains);
  });

  describe("loading and gating", () => {
    it("shows a skeleton and calls no service until an org is confirmed", () => {
      orgContext.mockReturnValue(null);
      const { container } = renderView();
      expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
      expect(screen.queryByRole("button", { name: /Refresh/ })).toBeNull();
      expect(buildReport).not.toHaveBeenCalled();
      expect(fetchSeries).not.toHaveBeenCalled();
      expect(fetchDomains).not.toHaveBeenCalled();
    });

    it("shows a skeleton while the report is pending, then the view", async () => {
      buildReport.mockReturnValue(new Promise(() => {}));
      const { container } = renderView();
      await waitFor(() => expect(buildReport).toHaveBeenCalled());
      expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
      expect(screen.queryByText("Enrolments")).toBeNull();
    });

    it("reads all three endpoints once for the org", async () => {
      await loaded();
      expect(buildReport).toHaveBeenCalledTimes(1);
      // The trend card fetches its own range (the 30 day preset by default).
      // The charts are lazy-loaded, so the read starts a tick later.
      await waitFor(() =>
        expect(fetchSeries).toHaveBeenCalledWith(
          { period: "30days" },
          expect.anything()
        )
      );
      expect(fetchDomains).toHaveBeenCalledTimes(1);
    });
  });

  describe("error", () => {
    it("shows the error message and retries from Try again", async () => {
      buildReport.mockRejectedValueOnce(new Error("Metrics are down"));
      renderView();
      expect(
        await screen.findByText("Couldn't build the stats view")
      ).toBeInTheDocument();
      expect(screen.getByText("Metrics are down")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      await screen.findByRole("heading", {
        name: "Enrolments by automation",
        level: 2,
      });
      expect(buildReport).toHaveBeenCalledTimes(2);
    });

    it("uses a generic message when the error is not an Error", async () => {
      buildReport.mockRejectedValueOnce("nope");
      renderView();
      expect(
        await screen.findByText("The automation metrics request failed.")
      ).toBeInTheDocument();
    });
  });

  describe("loaded", () => {
    it("shows the headline tiles with their hints", async () => {
      await loaded();
      expect(figure("Enrolments")).toHaveTextContent("1,234");
      expect(
        screen.getByText("entries into any of 3 automations")
      ).toBeInTheDocument();
      expect(figure("Messages delivered")).toHaveTextContent("500");
      expect(screen.getByText("200 opens · 50 clicks")).toBeInTheDocument();
      expect(figure("Completion")).toHaveTextContent("62.5%");
      expect(
        screen.getByText("enrolments that reached the end · last 30 days")
      ).toBeInTheDocument();
      expect(figure("Valid company domains")).toHaveTextContent("300");
      expect(screen.getByText("of 700 emails on file")).toBeInTheDocument();
    });

    it("shows the three rate meters", async () => {
      await loaded();
      expect(figure("Open rate")).toHaveTextContent("40.0%");
      expect(figure("Click-through rate")).toHaveTextContent("10.0%");
      expect(figure("Still running")).toHaveTextContent("66.7%");
      expect(screen.getByText("2 of 3 automations active")).toBeInTheDocument();
      expect(screen.getByText("200 opens · 500 delivered")).toBeInTheDocument();
      expect(screen.getByText("50 clicks · 500 delivered")).toBeInTheDocument();
    });

    it("shows the per-automation table with a link to each automation", async () => {
      buildReport.mockResolvedValue(
        report({
          rows: [
            row(),
            row({ id: "b2", name: "Paused flow", status: "paused" }),
          ],
        })
      );
      await loaded();
      const link = screen.getByRole("link", { name: "Welcome flow" });
      expect(link.getAttribute("href")).toContain("a1");
      expect(screen.getByText("active")).toBeInTheDocument();
      expect(screen.getByText("paused")).toBeInTheDocument();
      expect(
        screen.getByRole("columnheader", { name: "Delivered" })
      ).toBeInTheDocument();
      expect(screen.getAllByRole("row")).toHaveLength(3);
    });

    it("shows the footnotes with the 30 day and opt-in figures", async () => {
      await loaded();
      expect(screen.getByText(/77 in the last 30 days/)).toBeInTheDocument();
      expect(screen.getByText(/5 in the last 30\s+days/)).toBeInTheDocument();
      expect(
        screen.queryByText(/more automations than the stats view/)
      ).toBeNull();
    });

    it("renders the trend chart card once the series has loaded", async () => {
      await loaded();
      expect(
        await screen.findByRole("heading", {
          name: "Enrolments & deliveries over time",
        })
      ).toBeInTheDocument();
    });

    it("shows when the report was last updated", async () => {
      await loaded();
      expect(await screen.findByText(/^Updated /)).toBeInTheDocument();
    });
  });

  describe("empty and unknown data", () => {
    it("says there are no automations to report on", async () => {
      buildReport.mockResolvedValue(report({ rows: [] }));
      await loaded();
      expect(
        screen.getByText("No automations to report on")
      ).toBeInTheDocument();
      expect(screen.queryByRole("table")).toBeNull();
    });

    it("renders unknown figures as - and keeps real zeros as 0", async () => {
      buildReport.mockResolvedValue(
        report(
          {
            rows: [
              row({
                id: "u1",
                name: "Unknown stats",
                statsAvailable: false,
                delivered: 0,
                openRate: null,
                clickRate: null,
                captured: 0,
              }),
            ],
          },
          {
            completionRate: null,
            openRate: null,
            clickRate: null,
            runningPercent: null,
            captured: 0,
            delivered: 0,
          }
        )
      );
      await loaded();
      expect(figure("Completion")).toHaveTextContent("-No data");
      expect(figure("Open rate")).toHaveTextContent("-No data");
      expect(figure("Click-through rate")).toHaveTextContent("-No data");
      expect(figure("Still running")).toHaveTextContent("-No data");
      expect(figure("Enrolments")).toHaveTextContent(/^0$/);
      expect(figure("Messages delivered")).toHaveTextContent(/^0$/);

      const cells = screen.getAllByRole("row")[1].querySelectorAll("td");
      expect(cells[2]).toHaveTextContent(/^0$/);
      expect(cells[3]).toHaveTextContent("-No data");
      expect(cells[4]).toHaveTextContent("-No data");
      expect(cells[5]).toHaveTextContent("-No data");
      expect(cells[6]).toHaveTextContent(/^25\.0%$/);
    });

    it("keeps a real 0.0% rate as 0.0%, not unknown", async () => {
      buildReport.mockResolvedValue(
        report(
          { rows: [row({ openRate: 0, clickRate: 0, completionRate: 0 })] },
          { completionRate: 0, openRate: 0 }
        )
      );
      await loaded();
      expect(figure("Completion")).toHaveTextContent("0.0%");
      expect(figure("Open rate")).toHaveTextContent("0.0%");
      const cells = screen.getAllByRole("row")[1].querySelectorAll("td");
      expect(cells[4]).toHaveTextContent("0.0%");
      expect(cells[6]).toHaveTextContent("0.0%");
    });

    it("shows the company domains tile as - when the contact lookup fails", async () => {
      fetchDomains.mockRejectedValue(new Error("boom"));
      await loaded();
      await waitFor(() =>
        expect(
          screen.getByText("contact lookup unavailable")
        ).toBeInTheDocument()
      );
      expect(figure("Valid company domains")).toHaveTextContent("-No data");
      expect(
        screen.queryByText("No contacts have an email address yet")
      ).toBeNull();
      expect(screen.queryByText("No emails to measure.")).toBeNull();
    });

    it("says no contacts have an email when withEmail is 0", async () => {
      fetchDomains.mockResolvedValue({
        ...domains,
        withEmail: 0,
        companyDomain: 0,
        consumerDomain: 0,
      });
      await loaded();
      expect(
        await screen.findByText("no contacts have an email address")
      ).toBeInTheDocument();
      expect(figure("Valid company domains")).toHaveTextContent(/^0$/);
      expect(screen.getByText("No emails to measure.")).toBeInTheDocument();
    });

    it("lists the contacts the domain split leaves out", async () => {
      fetchDomains.mockResolvedValue({
        ...domains,
        byKind: {
          company: 300,
          personal: 400,
          disposable: 0,
          wallet_placeholder: 150,
          invalid: 0,
          unknown: 3,
        },
      });
      await loaded();
      expect(
        await screen.findByText(/Not counted: 150 wallet-only, 3 unclassified/)
      ).toBeInTheDocument();
    });

    it("shows the email types panel as unavailable when kinds are null", async () => {
      await loaded();
      expect(
        screen.getByText("Email types are unavailable right now.")
      ).toBeInTheDocument();
    });

    it("says the trend read failed instead of hiding the card", async () => {
      fetchSeries.mockRejectedValue(new Error("no series"));
      await loaded();
      expect(
        await screen.findByText(/Couldn't load this chart/)
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", {
          name: "Enrolments & deliveries over time",
        })
      ).toBeInTheDocument();
    });

    it("warns when the automations were truncated", async () => {
      buildReport.mockResolvedValue(report({ automationsTruncated: true }));
      await loaded();
      expect(
        screen.getByText(/more automations than the stats view reads/)
      ).toBeInTheDocument();
    });
  });

  describe("refresh", () => {
    it("refetches all three reads from the Refresh button", async () => {
      await loaded();
      await waitFor(() => expect(fetchDomains).toHaveBeenCalledTimes(1));
      fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
      await waitFor(() => expect(buildReport).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(fetchSeries).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(fetchDomains).toHaveBeenCalledTimes(2));
    });

    it("disables Refresh while a read is in flight", async () => {
      fetchDomains.mockReturnValue(new Promise(() => {}));
      await loaded();
      expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled();
      expect(tileOf("Valid company domains")).toBeTruthy();
      expect(screen.getByText("counting company domains…")).toBeInTheDocument();
    });
  });
});
