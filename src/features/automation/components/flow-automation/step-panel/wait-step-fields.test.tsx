import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WaitStepFields } from "./wait-step-fields";
import { useConditionCatalog } from "@/features/automation/hooks/use-condition-catalog";

vi.mock("@/features/automation/hooks/use-app-event-names", () => ({
  useAppEventNames: () => ["passport_completed"],
}));
vi.mock("@/features/automation/hooks/use-condition-catalog", () => ({
  useConditionCatalog: vi.fn(),
}));

const catalog = vi.mocked(useConditionCatalog);

const renderWait = (data: Record<string, unknown>) =>
  render(
    <WaitStepFields
      data={{ mode: "until_event", seconds: 172_800, ...data }}
      issues={[]}
      outlets={{ matched: true, timeout: true }}
      onChange={() => {}}
      onMode={() => {}}
    />
  );

describe("WaitStepFields: waiting for an event", () => {
  beforeEach(() => catalog.mockReset());

  it("on an older backend, offers only its built-in events: no typed name, no filters", () => {
    catalog.mockReturnValue({
      events: [],
      fields: null,
      supportsConditions: false,
    });
    renderWait({ waitFor: "email_opened" });
    // No free-text event box (the typed-name field is a text input).
    expect(screen.queryByPlaceholderText("passport_completed")).toBeNull();
    expect(screen.queryByText("Only if the event has (optional)")).toBeNull();
  });

  it("on a v2.5 backend, takes a typed custom event name and filters", () => {
    catalog.mockReturnValue({
      events: [],
      fields: [],
      supportsConditions: true,
    });
    renderWait({ waitFor: "passport_completed" });
    expect(
      screen.getByPlaceholderText("passport_completed")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Only if the event has (optional)")
    ).toBeInTheDocument();
  });
});
