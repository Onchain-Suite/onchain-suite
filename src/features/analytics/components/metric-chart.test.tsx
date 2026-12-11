import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ChartData } from "../contracts";
import { MetricChart } from "./metric-chart";

const data = (rows: ChartData["rows"], total: number | null): ChartData => ({
  categoryKey: "x",
  rows,
  series: [{ key: "v", label: "Sends" }],
  unit: "count",
  total,
});

describe("MetricChart number", () => {
  it("shows the server's total when it has one", () => {
    render(<MetricChart data={data([{ x: "a", v: 5 }], 120)} chart="number" />);
    expect(screen.getByText("120")).toBeInTheDocument();
  });

  it("adds the rows when every one is known", () => {
    render(
      <MetricChart
        data={data(
          [
            { x: "a", v: 5 },
            { x: "b", v: 7 },
          ],
          null
        )}
        chart="number"
      />
    );
    expect(screen.getByText("12")).toBeInTheDocument();
  });

  it("is unknown when any row is, never a sum over a gap", () => {
    render(
      <MetricChart
        data={data(
          [
            { x: "a", v: 5 },
            { x: "b", v: null },
          ],
          null
        )}
        chart="number"
      />
    );
    expect(screen.getByText("-")).toBeInTheDocument();
    expect(screen.queryByText("5")).toBeNull();
  });
});
