import { describe, expect, it } from "vitest";

import { describeChart, newChartSpec } from "./chart-spec";

describe("describeChart", () => {
  it("says how a chart follows time, not what it shows: the title already names the data", () => {
    expect(describeChart(newChartSpec("messages_by_channel"))).toBe(
      "Follows the period"
    );
    // A snapshot measure is always the latest numbers.
    expect(describeChart(newChartSpec("reachability"))).toBe("Latest");
  });
});

describe("newChartSpec", () => {
  it("starts on a measure a live workspace always has data for, not one that is usually empty", () => {
    const spec = newChartSpec();
    expect(spec.metric).toBe("new_contacts_by_week");
    expect(spec.title).toBe("New contacts");
  });
});
