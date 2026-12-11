import { describe, expect, it } from "vitest";

import type { Dashboard } from "../contracts";
import { errorMessage } from "./error-message";
import { viewHeading } from "./view-heading";

const dashboard = (over: Partial<Dashboard>): Dashboard =>
  ({ id: "x", name: "Team", builtIn: false, charts: [], ...over }) as Dashboard;

const base = {
  isIndex: false,
  dashboard: null,
  isLoading: false,
  customCount: 0,
};

describe("viewHeading", () => {
  it("counts the built-ins and invites a first own dashboard on the index", () => {
    expect(viewHeading({ ...base, isIndex: true })).toEqual({
      heading: "Analytics",
      sub: "4 built-in dashboards. Make your own for a team, a launch or a weekly review.",
    });
  });

  it("counts own dashboards on the index", () => {
    expect(viewHeading({ ...base, isIndex: true, customCount: 3 }).sub).toBe(
      "4 built-in dashboards and 3 of your own."
    );
  });

  it("names a built-in page by itself, with its one sentence", () => {
    const view = viewHeading({
      ...base,
      dashboard: dashboard({
        id: "engagement",
        name: "Engagement",
        builtIn: true,
      }),
    });
    expect(view.heading).toBe("Engagement");
    expect(view.sub).toMatch(/^What people opened/);
  });

  it("uses a custom dashboard's own name, with no sentence", () => {
    expect(viewHeading({ ...base, dashboard: dashboard({}) })).toEqual({
      heading: "Team",
      sub: undefined,
    });
  });

  it("waits while loading, then says not found", () => {
    expect(viewHeading({ ...base, isLoading: true }).heading).toBe("Analytics");
    expect(viewHeading(base).heading).toBe("Dashboard not found");
  });
});

describe("errorMessage", () => {
  it("prefers the error's message, else the fallback", () => {
    expect(errorMessage(new Error("Nope"), "fallback")).toBe("Nope");
    expect(errorMessage(new Error(""), "fallback")).toBe("fallback");
    expect(errorMessage("string", "fallback")).toBe("fallback");
  });
});
