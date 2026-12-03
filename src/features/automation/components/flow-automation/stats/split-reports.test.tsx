import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SplitReports } from "./split-reports";
import { readSplitReports } from "@/features/automation/utils/split-report";

const reports = readSplitReports([
  {
    nodeId: "split-1",
    winnerMetric: "goal_conversions",
    winnerMetricSource: "configured",
    variants: [
      {
        variant: "A",
        isControl: false,
        inGraph: true,
        entries: 500,
        clicks: 80,
        clickRate: 16,
        goalConversions: 100,
        conversionRate: 20,
      },
      {
        variant: "holdout",
        isControl: true,
        inGraph: true,
        entries: 200,
        clicks: 0,
        clickRate: 0,
        goalConversions: 20,
        conversionRate: 10,
      },
      {
        variant: "C",
        isControl: false,
        inGraph: false,
        entries: 30,
        clicks: 1,
        clickRate: 3.3,
        goalConversions: 2,
        conversionRate: 6.7,
      },
    ],
    recommendation: {
      metric: "goal_conversions",
      status: "winner",
      winner: "A",
      z: 4.4,
      reason: "x",
      rule: { minEntriesPerVariant: 100, minSuccesses: 10, confidence: 0.95 },
    },
  },
]);

describe("SplitReports", () => {
  it("shows the verdict, the control, and greys a removed version", () => {
    render(
      <SplitReports
        reports={reports}
        titles={new Map([["split-1", "A/B split: Nudge copy"]])}
        hasGoal
      />
    );
    expect(screen.getByText("A/B split: Nudge copy")).toBeInTheDocument();
    expect(
      screen.getByText("A is winning on goal conversions (95% confidence)")
    ).toBeInTheDocument();
    expect(screen.getByText("Control")).toBeInTheDocument();
    expect(screen.getByText("Winning")).toBeInTheDocument();
    expect(screen.getByText("Removed from the journey")).toBeInTheDocument();
    expect(screen.getByText("C").closest("tr")).toHaveClass("opacity-50");
  });

  it("renders nothing without a split", () => {
    const { container } = render(
      <SplitReports reports={[]} titles={new Map()} hasGoal={false} />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
