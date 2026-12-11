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

  it("shows a slice's name, share and count in the middle while it is hovered", () => {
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
    // The legend row is hovered the same way a slice is.
    fireEvent.mouseEnter(screen.getByText("In-app push").closest("li")!);
    expect(screen.getAllByText("In-app push").length).toBeGreaterThan(1);
    expect(screen.getAllByText("36.2%").length).toBeGreaterThan(1);
    expect(screen.getByText("170 sent")).toBeTruthy();
    fireEvent.mouseLeave(
      screen.getByText("In-app push", { selector: "li *" }).closest("li")!
    );
    expect(screen.getByText("470")).toBeTruthy();
  });
});
