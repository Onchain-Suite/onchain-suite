import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AutomationStats } from "./automation-stats";

const base = { active: 2, entries: 10, conversions: 1 };

describe("AutomationStats revenue tile", () => {
  it("shows - for unknown revenue, never $0", () => {
    render(<AutomationStats stats={{ ...base, revenue: null }} />);
    expect(screen.queryByText("$0")).not.toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("shows a known revenue, including a real $0", () => {
    const { unmount } = render(
      <AutomationStats stats={{ ...base, revenue: 0 }} />
    );
    expect(screen.getByText("$0")).toBeInTheDocument();
    unmount();
    render(<AutomationStats stats={{ ...base, revenue: 12500 }} />);
    expect(screen.getByText("$13k")).toBeInTheDocument();
  });
});
