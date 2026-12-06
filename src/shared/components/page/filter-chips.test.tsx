import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FilterChips, validChip } from "./filter-chips";

type Key = "all" | "active" | "paused";

const renderChips = (counts: Record<Key, number | undefined>) => {
  const onChange = vi.fn();
  render(
    <FilterChips<Key>
      label="Filter Loops by status"
      value="all"
      onChange={onChange}
      chips={[
        { key: "all", label: "All", count: counts.all },
        { key: "active", label: "Live", count: counts.active },
        { key: "paused", label: "Paused", count: counts.paused },
      ]}
    />
  );
  return onChange;
};

describe("FilterChips", () => {
  it("shows known counts, including a real 0", () => {
    renderChips({ all: 7, active: 0, paused: 2 });
    expect(screen.getByRole("radio", { name: /All/ }).textContent).toBe(
      "All · 7"
    );
    expect(screen.getByRole("radio", { name: /Live/ }).textContent).toBe(
      "Live · 0"
    );
  });

  it("shows an unknown count as '-' with 'No data' for screen readers, never 0", () => {
    renderChips({ all: 7, active: undefined, paused: 2 });
    const chip = screen.getByRole("radio", { name: /Live/ });
    expect(chip.textContent).toContain("-");
    expect(chip.textContent).not.toContain("0");
    expect(chip).toHaveAccessibleName(/No data/);
  });

  it("marks the selected chip and reports a click on another", () => {
    const onChange = renderChips({ all: 1, active: 1, paused: 0 });
    expect(screen.getByRole("radio", { name: /All/ })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    fireEvent.click(screen.getByRole("radio", { name: /Paused/ }));
    expect(onChange).toHaveBeenCalledWith("paused");
  });
});

describe("validChip", () => {
  it("falls back when a remembered value is no longer a chip", () => {
    expect(validChip("archived", ["all", "active"] as const, "all")).toBe(
      "all"
    );
    expect(validChip(42, ["all", "active"] as const, "all")).toBe("all");
    expect(validChip("active", ["all", "active"] as const, "all")).toBe(
      "active"
    );
  });
});
