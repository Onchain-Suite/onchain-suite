import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PerformanceChart, type PerformancePoint } from "./performance-chart";

// jsdom gives ResponsiveContainer a 0x0 box, so real Recharts draws nothing
// and exposes no pointer events. Recharts is replaced by thin stand-ins that
// render the reference marks as plain elements and hand the AreaChart mouse
// handlers to the test, which calls them the way Recharts does
// (`{ activeTooltipIndex }`). motion's reduced-motion hook is stubbed too.
interface ChartProps {
  children: ReactNode;
}
interface ReferenceLineProps {
  x: string;
}
interface ReferenceAreaProps {
  x1: string;
  x2: string;
}
interface ChartHandlers {
  onMouseDown: (state: unknown) => void;
  onMouseMove: (state: unknown) => void;
  onMouseUp: () => void;
  onMouseLeave: () => void;
}
let chart: ChartHandlers;

vi.mock("motion/react", () => ({ useReducedMotion: () => false }));
vi.mock("recharts", () => {
  const Nothing = () => null;
  return {
    AreaChart: (props: ChartHandlers & ChartProps) => {
      chart = props;
      return <div data-testid="area-chart">{props.children}</div>;
    },
    ResponsiveContainer: ({ children }: ChartProps) => <div>{children}</div>,
    ReferenceLine: ({ x }: ReferenceLineProps) => (
      <div data-testid="reference-line" data-x={x} />
    ),
    ReferenceArea: ({ x1, x2 }: ReferenceAreaProps) => (
      <div data-testid="reference-area" data-x1={x1} data-x2={x2} />
    ),
    Area: Nothing,
    CartesianGrid: Nothing,
    Tooltip: Nothing,
    XAxis: Nothing,
    YAxis: Nothing,
  };
});

const data: PerformancePoint[] = [
  { date: "2026-12-01", entries: 3, completed: 1 },
  { date: "2026-12-02", entries: 5, completed: 2 },
  { date: "2026-12-03", entries: 0, completed: 0 },
  { date: "2026-12-04", entries: 7, completed: 4 },
];
interface Window {
  from: string | null;
  to: string | null;
}
const none: Window = { from: null, to: null };

interface SetupOptions {
  data?: PerformancePoint[];
  selected?: Window;
}
const setup = (over: SetupOptions = {}) => {
  const onSelectWindow = vi.fn();
  render(
    <PerformanceChart
      data={over.data ?? data}
      selected={over.selected ?? none}
      onSelectWindow={onSelectWindow}
    />
  );
  return onSelectWindow;
};
const down = (i: unknown) =>
  act(() => chart.onMouseDown({ activeTooltipIndex: i }));
const move = (i: unknown) =>
  act(() => chart.onMouseMove({ activeTooltipIndex: i }));
const up = () => act(() => chart.onMouseUp());

describe("PerformanceChart", () => {
  beforeEach(() => {
    chart = undefined as never;
  });

  it("shows an empty state, and no chart, without data", () => {
    setup({ data: [] });
    expect(screen.getByText("No performance data yet")).toBeInTheDocument();
    expect(screen.queryByTestId("area-chart")).toBeNull();
  });

  it("describes the drag and click gesture for screen readers", () => {
    setup();
    const hint = screen.getByText(/Drag across the chart, or click a day/);
    expect(hint).toHaveClass("sr-only");
    expect(hint.id).toBeTruthy();
    expect(
      (screen.getByTestId("area-chart").parentElement as HTMLElement)
        .parentElement
    ).toHaveAttribute("aria-describedby", hint.id);
  });

  it("selects one UTC day on a click that never moved", () => {
    const onSelectWindow = setup();
    down(1);
    up();
    expect(onSelectWindow).toHaveBeenCalledTimes(1);
    expect(onSelectWindow).toHaveBeenCalledWith({
      from: "2026-12-02T00:00:00.000Z",
      to: "2026-12-03T00:00:00.000Z",
    });
  });

  it("selects the dragged range through the last day, end exclusive", () => {
    const onSelectWindow = setup();
    down(0);
    move(2);
    up();
    expect(onSelectWindow).toHaveBeenCalledWith({
      from: "2026-12-01T00:00:00.000Z",
      to: "2026-12-04T00:00:00.000Z",
    });
  });

  it("gives the same window when dragging right to left", () => {
    const onSelectWindow = setup();
    down(3);
    move(1);
    up();
    expect(onSelectWindow).toHaveBeenCalledWith({
      from: "2026-12-02T00:00:00.000Z",
      to: "2026-12-05T00:00:00.000Z",
    });
  });

  it("accepts a numeric-string index from Recharts", () => {
    const onSelectWindow = setup();
    down("2");
    up();
    expect(onSelectWindow).toHaveBeenCalledWith({
      from: "2026-12-03T00:00:00.000Z",
      to: "2026-12-04T00:00:00.000Z",
    });
  });

  it("ignores a press that is not over a day", () => {
    const onSelectWindow = setup();
    down(undefined);
    up();
    down(-1);
    up();
    expect(onSelectWindow).not.toHaveBeenCalled();
  });

  it("does nothing on mouse up without a press", () => {
    const onSelectWindow = setup();
    up();
    expect(onSelectWindow).not.toHaveBeenCalled();
  });

  it("drops the drag when the pointer leaves the chart", () => {
    const onSelectWindow = setup();
    down(0);
    act(() => chart.onMouseLeave());
    up();
    expect(onSelectWindow).not.toHaveBeenCalled();
    expect(screen.queryByTestId("reference-line")).toBeNull();
  });

  it("selects nothing when the days are not YYYY-MM-DD buckets", () => {
    const onSelectWindow = setup({
      data: [{ date: "-", entries: 1, completed: 0 }],
    });
    down(0);
    up();
    expect(onSelectWindow).not.toHaveBeenCalled();
  });

  it("selects nothing when the index is past the data", () => {
    const onSelectWindow = setup();
    down(9);
    up();
    expect(onSelectWindow).not.toHaveBeenCalled();
  });

  describe("shading", () => {
    it("shows no mark without a window or drag", () => {
      setup();
      expect(screen.queryByTestId("reference-line")).toBeNull();
      expect(screen.queryByTestId("reference-area")).toBeNull();
    });

    it("marks a one-day window with a line", () => {
      setup({
        selected: {
          from: "2026-12-02T00:00:00.000Z",
          to: "2026-12-03T00:00:00.000Z",
        },
      });
      expect(screen.getByTestId("reference-line")).toHaveAttribute(
        "data-x",
        "2026-12-02"
      );
      expect(screen.queryByTestId("reference-area")).toBeNull();
    });

    it("shades a multi-day window as an area", () => {
      setup({
        selected: {
          from: "2026-12-02T00:00:00.000Z",
          to: "2026-12-04T00:00:00.000Z",
        },
      });
      const area = screen.getByTestId("reference-area");
      expect(area).toHaveAttribute("data-x1", "2026-12-02");
      expect(area).toHaveAttribute("data-x2", "2026-12-03");
      expect(screen.queryByTestId("reference-line")).toBeNull();
    });

    it("shades nothing for a window outside the plotted days", () => {
      setup({
        selected: {
          from: "2025-01-01T00:00:00.000Z",
          to: "2025-01-03T00:00:00.000Z",
        },
      });
      expect(screen.queryByTestId("reference-line")).toBeNull();
      expect(screen.queryByTestId("reference-area")).toBeNull();
    });

    it("previews the drag, which wins over the selected window", () => {
      setup({
        selected: {
          from: "2026-12-04T00:00:00.000Z",
          to: "2026-12-05T00:00:00.000Z",
        },
      });
      down(0);
      expect(screen.getByTestId("reference-line")).toHaveAttribute(
        "data-x",
        "2026-12-01"
      );
      move(2);
      const area = screen.getByTestId("reference-area");
      expect(area).toHaveAttribute("data-x1", "2026-12-01");
      expect(area).toHaveAttribute("data-x2", "2026-12-03");
      up();
      expect(screen.getByTestId("reference-line")).toHaveAttribute(
        "data-x",
        "2026-12-04"
      );
    });

    it("ignores pointer moves when no drag has started", () => {
      setup();
      move(2);
      expect(screen.queryByTestId("reference-area")).toBeNull();
    });
  });
});
