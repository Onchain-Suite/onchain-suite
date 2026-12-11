import { beforeEach, describe, expect, it } from "vitest";

import type { ChartSpec } from "../contracts";
import { useDashboardLayout } from "./dashboard-layout.store";

const chart = (id: string): ChartSpec => ({
  id,
  title: id,
  metric: "reach_over_time",
  chart: "line",
  span: 1,
});

describe("dashboard layout store", () => {
  beforeEach(() => useDashboardLayout.getState().end());

  it("starts not editing, and begins from a copy of the saved charts", () => {
    const saved = [chart("a"), chart("b")];
    expect(useDashboardLayout.getState().draft).toBeNull();
    useDashboardLayout.getState().begin(saved);
    useDashboardLayout.getState().setSpan("a", 3);
    expect(useDashboardLayout.getState().draft?.[0]?.span).toBe(3);
    expect(saved[0]?.span).toBe(1);
  });

  it("takes a new order, a width and a removal, and drops them all on end", () => {
    const s = useDashboardLayout.getState();
    s.begin([chart("a"), chart("b"), chart("c")]);
    s.setOrder([chart("c"), chart("a"), chart("b")]);
    s.remove("a");
    expect(useDashboardLayout.getState().draft?.map((c) => c.id)).toEqual([
      "c",
      "b",
    ]);
    s.end();
    expect(useDashboardLayout.getState().draft).toBeNull();
  });

  it("ignores edits when nothing is being edited", () => {
    useDashboardLayout.getState().setSpan("a", 2);
    useDashboardLayout.getState().remove("a");
    expect(useDashboardLayout.getState().draft).toBeNull();
  });
});
