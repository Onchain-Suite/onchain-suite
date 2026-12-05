import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EntriesSection } from "./entries-section";
import { EMPTY_ENTRY_FILTERS } from "@/features/automation/utils/entry-filters";
import {
  EMPTY_FACETS,
  readEntryPage,
} from "@/features/automation/utils/entry-rows";

const base = {
  facets: EMPTY_FACETS,
  isLoading: false,
  isFetching: false,
  isError: false,
  onRetry: () => {},
  onPageChange: () => {},
};

const filtered = {
  ...EMPTY_ENTRY_FILTERS,
  emailKinds: ["company" as const],
};

describe("EntriesSection states", () => {
  it("says nothing matched and offers to clear when filters match no one", () => {
    const onFiltersChange = vi.fn();
    render(
      <EntriesSection
        {...base}
        filters={filtered}
        onFiltersChange={onFiltersChange}
        entries={readEntryPage({ items: [], meta: { filters: {} } })}
      />
    );
    expect(
      screen.getByText("No entries match these filters")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onFiltersChange).toHaveBeenCalledWith(EMPTY_ENTRY_FILTERS);
  });

  it("shows the plain empty state without filters", () => {
    render(
      <EntriesSection
        {...base}
        filters={EMPTY_ENTRY_FILTERS}
        onFiltersChange={() => {}}
        entries={readEntryPage({ items: [] })}
      />
    );
    expect(screen.getByText("No entries yet")).toBeInTheDocument();
  });

  it("shows loading, and an error with a retry", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <EntriesSection
        {...base}
        isLoading
        filters={filtered}
        onFiltersChange={() => {}}
        entries={readEntryPage(undefined)}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading entries");
    rerender(
      <EntriesSection
        {...base}
        isError
        errorMessage="event must be an app event name"
        onRetry={onRetry}
        filters={filtered}
        onFiltersChange={() => {}}
        entries={readEntryPage(undefined)}
      />
    );
    expect(
      screen.getByText(/event must be an app event name/)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("warns when the backend ignored the filters", () => {
    render(
      <EntriesSection
        {...base}
        filters={filtered}
        onFiltersChange={() => {}}
        entries={readEntryPage({
          items: [{ id: "a", timestamp: "2026-12-01T00:00:00Z" }],
          meta: { page: 1 },
        })}
      />
    );
    expect(screen.getByRole("note")).toHaveTextContent(
      "does not support entry filters"
    );
  });

  it("toggles an email-type chip and shows unknown counts as a dash", () => {
    const onFiltersChange = vi.fn();
    render(
      <EntriesSection
        {...base}
        filters={EMPTY_ENTRY_FILTERS}
        onFiltersChange={onFiltersChange}
        entries={readEntryPage({ items: [] })}
      />
    );
    const chip = screen.getByRole("button", { name: /Personal/ });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    expect(chip).toHaveTextContent("-");
    expect(chip).toHaveTextContent("No data");
    fireEvent.click(chip);
    expect(onFiltersChange).toHaveBeenCalledWith({
      ...EMPTY_ENTRY_FILTERS,
      emailKinds: ["personal"],
    });
  });
});
