import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { AutomationReportRow } from "../automation-report.service";
import {
  AutomationTrendChart,
  CapturedByAutomationChart,
  CompanyDomainChart,
  DeliveryFunnelChart,
  EngagementByAutomationChart,
} from "./automation-report-charts";

// Recharts' ResponsiveContainer measures 0x0 in jsdom, so no plot marks are
// drawn here. These tests pin the card chrome that is real DOM: titles,
// descriptions, empty states and the HTML legends and readouts.

const row = (over: Partial<AutomationReportRow>): AutomationReportRow => ({
  id: "a1",
  name: "Welcome flow",
  status: "active",
  captured: 0,
  optInEmailsSent: 0,
  completionRate: 0,
  delivered: 0,
  opened: 0,
  clicked: 0,
  openRate: null,
  clickRate: null,
  statsAvailable: true,
  ...over,
});

const legendItem = (label: string) =>
  screen.getByText(label).closest("li") as HTMLElement;

describe("AutomationTrendChart", () => {
  it("shows the card and a legend with the summed totals", () => {
    render(
      <AutomationTrendChart
        series={
          [
            { date: "2026-10-26", entries: 1200, delivered: 3 },
            { date: "2026-10-27", entries: 34, delivered: 4 },
          ] as never
        }
      />
    );
    expect(
      screen.getByRole("heading", { name: "Enrolments & deliveries over time" })
    ).toBeInTheDocument();
    expect(
      within(legendItem("Enrolments")).getByText("1,234")
    ).toBeInTheDocument();
    expect(within(legendItem("Delivered")).getByText("7")).toBeInTheDocument();
    expect(
      screen.queryByText("No automation activity in this window yet")
    ).toBeNull();
  });

  it("shows the empty state for no points and for all-zero points", () => {
    const { rerender } = render(<AutomationTrendChart series={[]} />);
    expect(
      screen.getByText("No automation activity in this window yet")
    ).toBeInTheDocument();
    rerender(
      <AutomationTrendChart
        series={[{ date: "2026-10-26", entries: 0, delivered: 0 }] as never}
      />
    );
    expect(
      screen.getByText("No automation activity in this window yet")
    ).toBeInTheDocument();
  });

  it("keeps a real zero in the legend when only one series has data", () => {
    render(
      <AutomationTrendChart
        series={[{ date: "2026-10-26", entries: 5, delivered: 0 }] as never}
      />
    );
    expect(within(legendItem("Enrolments")).getByText("5")).toBeInTheDocument();
    // formatCount(0) is "0", but the legend hides falsy value strings only,
    // and "0" is a non-empty string, so it renders.
    expect(within(legendItem("Delivered")).getByText("0")).toBeInTheDocument();
  });
});

describe("CompanyDomainChart", () => {
  it("shows the centre readout, legend and company share", () => {
    render(
      <CompanyDomainChart
        companyDomain={1}
        consumerDomain={3}
        totalEmails={4}
        truncated={false}
      />
    );
    expect(screen.getByText("emails on file")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(
      within(legendItem("Company domains")).getByText("1")
    ).toBeInTheDocument();
    expect(
      within(legendItem("Consumer providers")).getByText("3")
    ).toBeInTheDocument();
    expect(
      screen.getByText("25.0% of emails are on a company domain.")
    ).toBeInTheDocument();
  });

  it("notes when the counts are sampled", () => {
    render(
      <CompanyDomainChart
        companyDomain={2}
        consumerDomain={2}
        totalEmails={4}
        truncated
      />
    );
    expect(
      screen.getByText(
        "50.0% of emails are on a company domain. Sampled from the contacts scanned so far."
      )
    ).toBeInTheDocument();
  });

  it("shows the empty state, not a 0 readout, when no emails exist", () => {
    render(
      <CompanyDomainChart
        companyDomain={0}
        consumerDomain={0}
        totalEmails={0}
        truncated={false}
      />
    );
    expect(screen.getByText("No emails to measure.")).toBeInTheDocument();
    expect(screen.queryByText("emails on file")).toBeNull();
    expect(screen.queryByText(/of emails are on a company domain/)).toBeNull();
  });

  it("shows unknown, not a claim about contacts, when the lookup has no data", () => {
    render(
      <CompanyDomainChart
        companyDomain={null}
        consumerDomain={null}
        totalEmails={null}
        truncated={false}
      />
    );
    expect(screen.getByText("No data")).toBeInTheDocument();
    expect(screen.queryByText("No emails to measure.")).toBeNull();
    expect(screen.queryByText("emails on file")).toBeNull();
  });
});

describe("DeliveryFunnelChart", () => {
  it("shows the card when something was delivered", () => {
    render(<DeliveryFunnelChart delivered={10} opened={5} clicked={1} />);
    expect(
      screen.getByRole("heading", { name: "Delivery funnel" })
    ).toBeInTheDocument();
    expect(screen.queryByText("No messages delivered yet")).toBeNull();
  });

  it("shows the empty state when nothing was delivered, even with opens", () => {
    render(<DeliveryFunnelChart delivered={0} opened={5} clicked={1} />);
    expect(screen.getByText("No messages delivered yet")).toBeInTheDocument();
  });
});

describe("CapturedByAutomationChart", () => {
  it("shows the empty state when no automation has enrolled anyone", () => {
    render(
      <CapturedByAutomationChart
        rows={[row({ captured: 0 }), row({ id: "a2", captured: 0 })]}
      />
    );
    expect(
      screen.getByText("No automation has enrolled a contact yet")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Entries into each automation.")
    ).toBeInTheDocument();
  });

  it("describes the plain list when every ranked row fits", () => {
    render(
      <CapturedByAutomationChart rows={[row({ id: "a", captured: 3 })]} />
    );
    expect(
      screen.getByText("Entries into each automation.")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("No automation has enrolled a contact yet")
    ).toBeNull();
  });

  it("says top N when the tail is folded into Other", () => {
    const rows = [1, 2, 3, 4].map((n) =>
      row({ id: `a${n}`, name: `Flow ${n}`, captured: n })
    );
    render(<CapturedByAutomationChart rows={rows} limit={2} />);
    expect(
      screen.getByText("Entries into each automation, top 2.")
    ).toBeInTheDocument();
  });

  it("does not mutate the rows it was given", () => {
    const rows = [row({ id: "a", captured: 1 }), row({ id: "b", captured: 9 })];
    render(<CapturedByAutomationChart rows={rows} />);
    expect(rows.map((r) => r.id)).toEqual(["a", "b"]);
  });
});

describe("EngagementByAutomationChart", () => {
  it("shows the card and legend when one automation has rates", () => {
    render(
      <EngagementByAutomationChart
        rows={[row({ delivered: 10, openRate: 40, clickRate: 5 })]}
      />
    );
    expect(
      screen.getByRole("heading", { name: "Open rate vs CTR by automation" })
    ).toBeInTheDocument();
    expect(screen.getByText("Open rate")).toBeInTheDocument();
    expect(screen.getByText("CTR")).toBeInTheDocument();
    expect(
      screen.queryByText("No automation has delivered an email yet")
    ).toBeNull();
  });

  it.each([
    [
      "stats are unavailable",
      { statsAvailable: false, delivered: 10, openRate: 1, clickRate: 1 },
    ],
    ["nothing was delivered", { delivered: 0, openRate: 0, clickRate: 0 }],
    [
      "the open rate is unknown",
      { delivered: 10, openRate: null, clickRate: 1 },
    ],
    [
      "the click rate is unknown",
      { delivered: 10, openRate: 1, clickRate: null },
    ],
  ])("leaves a row out when %s", (_name, over) => {
    render(<EngagementByAutomationChart rows={[row(over)]} />);
    expect(
      screen.getByText("No automation has delivered an email yet")
    ).toBeInTheDocument();
  });

  it("keeps a row whose real rates are 0", () => {
    render(
      <EngagementByAutomationChart
        rows={[row({ delivered: 10, openRate: 0, clickRate: 0 })]}
      />
    );
    expect(
      screen.queryByText("No automation has delivered an email yet")
    ).toBeNull();
  });
});
