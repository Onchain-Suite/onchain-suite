import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatsOverviewCards } from "./stats-overview-cards";
import { readStatsOverview } from "@/features/automation/utils/stats-overview";

describe("StatsOverviewCards", () => {
  it("labels the per-flow Entries card all-time, not 30 days", () => {
    render(
      <StatsOverviewCards
        overview={readStatsOverview({ entries: 230 })}
        hasGoal={false}
      />
    );
    expect(screen.getByText("Entries · all time")).toBeInTheDocument();
    expect(screen.queryByText(/30d|30 days/)).toBeNull();
  });
});
