import { describe, expect, it } from "vitest";

import { planStatusView } from "./plan-status";

const sub = (over: Record<string, unknown> = {}) =>
  ({
    hasSubscription: true,
    status: "active",
    cancelAtPeriodEnd: false,
    currentPeriodEnd: "2026-11-24T12:00:00.000Z",
    ...over,
  }) as Parameters<typeof planStatusView>[0];

describe("planStatusView", () => {
  it("prefers the subscription lifecycle", () => {
    expect(planStatusView(sub(), "canceled")).toMatchObject({
      label: "Active",
      tone: "success",
    });
  });

  it("carries the lifecycle note", () => {
    const out = planStatusView(sub({ cancelAtPeriodEnd: true }), "");
    expect(out.label).toBe("Canceling");
    expect(out.tone).toBe("danger");
    expect(out.note).toMatch(/^Ends /);
  });

  it("falls back to the legacy status, capitalised", () => {
    expect(planStatusView(undefined, "active")).toEqual({
      label: "Active",
      note: undefined,
      tone: "success",
    });
  });

  it("reads an underscored legacy status as words", () => {
    expect(planStatusView(undefined, "past_due").label).toBe("Past due");
  });

  it("tones the legacy status", () => {
    expect(planStatusView(undefined, "past_due").tone).toBe("danger");
    expect(planStatusView(undefined, "canceled").tone).toBe("danger");
    expect(planStatusView(undefined, "pending").tone).toBe("pending");
  });

  it("has no label when nothing is known", () => {
    expect(planStatusView(undefined, "")).toEqual({
      label: "",
      note: undefined,
      tone: "pending",
    });
  });
});
