import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AnalyticsDonutChart } from "./analytics-donut-chart";

const OVERLAPPING = [
  { channel: "Email", value: 90 },
  { channel: "In-app push", value: 70 },
  { channel: "Both", value: 40 },
];

describe("AnalyticsDonutChart", () => {
  it("shows the stated whole, not the sum of slices that overlap", () => {
    render(
      <AnalyticsDonutChart
        data={OVERLAPPING}
        labelKey="channel"
        valueKey="value"
        valueLabel="Contacts"
        total={120}
      />
    );
    // 90 + 70 + 40 is 200, which would double-count the contacts in "Both".
    expect(screen.getByText("120")).toBeTruthy();
    expect(screen.queryByText("200")).toBeNull();
    expect(screen.getByText("75.0%")).toBeTruthy();
  });

  it("sums the slices when no whole is stated", () => {
    render(
      <AnalyticsDonutChart
        data={[
          { channel: "Email", value: 300 },
          { channel: "In-app push", value: 170 },
        ]}
        labelKey="channel"
        valueKey="value"
        total={null}
      />
    );
    expect(screen.getByText("470")).toBeTruthy();
  });

  it("shows a hovered slice's own count in the middle, with its share beneath", () => {
    render(
      <AnalyticsDonutChart
        data={[
          { channel: "Email", value: 300 },
          { channel: "In-app push", value: 170 },
        ]}
        labelKey="channel"
        valueKey="value"
        valueLabel="Sent"
        total={470}
      />
    );
    expect(screen.getByText("470")).toBeTruthy();
    const row = screen.getByText("In-app push").closest("li")!;
    fireEvent.mouseEnter(row);
    // The count is in the legend row and now also the big figure in the middle.
    expect(screen.getAllByText("170").length).toBe(2);
    expect(screen.getByText("36.2% of 470")).toBeTruthy();
    fireEvent.mouseLeave(row);
    expect(screen.getByText("470")).toBeTruthy();
    expect(screen.queryByText("36.2% of 470")).toBeNull();
  });

  it("lists each slice's count beside its share", () => {
    render(
      <AnalyticsDonutChart
        data={[
          { channel: "Email", value: 300 },
          { channel: "In-app push", value: 170 },
        ]}
        labelKey="channel"
        valueKey="value"
        total={470}
      />
    );
    const row = screen.getByText("In-app push").closest("li")!;
    expect(row.textContent).toContain("170");
    expect(row.textContent).toContain("36.2%");
  });
});
