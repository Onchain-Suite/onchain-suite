import { describe, expect, it } from "vitest";

import { planLocalImport } from "./local-import";

const stored = (dashboards: unknown[]) =>
  JSON.stringify({ dashboards, links: [] });
const chart = (over: Record<string, unknown> = {}) => ({
  id: "old",
  title: "Reach",
  metric: "reach_over_time",
  chart: "line",
  ...over,
});

describe("planLocalImport", () => {
  it("moves custom dashboards oldest first, up to the room the plan has", () => {
    const plan = planLocalImport(
      stored([
        { id: "b", name: "Newer", createdAt: "2026-12-05", charts: [chart()] },
        { id: "a", name: "Older", createdAt: "2026-12-01", charts: [chart()] },
      ]),
      1,
      0
    );
    expect(plan.custom.map((d) => d.name)).toEqual(["Older"]);
    expect(plan.skipped).toBe(1);
  });

  it("counts dashboards already on the account against the limit", () => {
    const raw = stored([{ id: "a", name: "A", createdAt: "1", charts: [] }]);
    expect(planLocalImport(raw, 1, 1)).toMatchObject({
      custom: [],
      skipped: 1,
    });
    expect(planLocalImport(raw, -1, 5).custom).toHaveLength(1);
  });

  it("carries charts added to a built-in page, and ignores built-ins with none", () => {
    const plan = planLocalImport(
      stored([
        { id: "overview", name: "Overview", builtIn: true, charts: [chart()] },
        { id: "retention", name: "Retention", builtIn: true, charts: [] },
      ]),
      1,
      0
    );
    expect(plan.builtIn.map((b) => b.id)).toEqual(["overview"]);
    expect(plan.custom).toEqual([]);
  });

  it("keeps only charts the server will accept, with fresh ids and a width of 1", () => {
    const plan = planLocalImport(
      stored([
        {
          id: "a",
          name: "A",
          createdAt: "1",
          charts: [
            chart({ metric: "gone_forever" }),
            chart({ chart: "radar", title: "  " }),
            chart({ chart: "table" }),
          ],
        },
      ]),
      1,
      0
    );
    const charts = plan.custom[0]?.charts ?? [];
    expect(charts.map((c) => [c.chart, c.title, c.span])).toEqual([
      ["line", "Wallets reached", 1],
      ["table", "Reach", 1],
    ]);
    expect(charts[0]?.id).not.toBe("old");
  });

  it("caps tables at 3 and charts at 12", () => {
    const many = Array.from({ length: 14 }, () => chart({ chart: "table" }));
    const charts =
      planLocalImport(
        stored([{ id: "a", name: "A", createdAt: "1", charts: many }]),
        1,
        0
      ).custom[0]?.charts ?? [];
    expect(charts).toHaveLength(3);
  });

  it("treats missing or broken storage as nothing to move", () => {
    expect(planLocalImport(null, 1, 0)).toEqual({
      custom: [],
      builtIn: [],
      skipped: 0,
    });
    expect(planLocalImport("{nope", 1, 0).custom).toEqual([]);
    expect(
      planLocalImport(stored([{ id: "a", name: "  " }]), 1, 0).custom
    ).toEqual([]);
  });
});
