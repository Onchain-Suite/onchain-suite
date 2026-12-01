import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { BranchStepFields } from "./branch-step-fields";
import { FieldChangedTriggerFields } from "./field-changed-trigger-fields";
import { WaitStepFields } from "./wait-step-fields";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";

vi.mock("@/features/automation/automation.service", () => ({
  automationService: {
    getEventsCatalog: () => Promise.resolve(["passport_completed"]),
  },
}));

const wrap = (ui: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
  );

const serverIssue = (code: string, path: string): BuilderIssue => ({
  id: code,
  severity: "error",
  code,
  message: `${code} message`,
  nodeId: "n",
  path,
  source: "server",
});

describe("FieldChangedTriggerFields", () => {
  it("points to Settings when the workspace has no fields", () => {
    wrap(
      <FieldChangedTriggerFields
        data={{}}
        fields={[]}
        issues={[]}
        onChange={vi.fn()}
      />
    );
    expect(
      screen.getByRole("link", { name: /Settings, Contact fields/ })
    ).toHaveAttribute("href", "/settings?tab=fields");
  });

  it("says what fires it and shows the server's issue on the field", () => {
    wrap(
      <FieldChangedTriggerFields
        data={{ key: "points", op: "crossed_above", value: 1000 }}
        fields={[
          { key: "points", label: "Points", type: "number", options: [] },
        ]}
        issues={[serverIssue("FIELD_TRIGGER_VALUE_INVALID", "data.value")]}
        onChange={vi.fn()}
      />
    );
    expect(screen.getByText(/When Points crosses above 1,000/)).toBeTruthy();
    expect(screen.getByText(/once per crossing/)).toBeTruthy();
    expect(
      screen.getByText("FIELD_TRIGGER_VALUE_INVALID message")
    ).toBeTruthy();
  });
});

describe("WaitStepFields", () => {
  it("asks the builder to fork when switching to wait for an event", () => {
    const onMode = vi.fn();
    wrap(
      <WaitStepFields
        data={{ seconds: 172800 }}
        issues={[]}
        outlets={{ matched: true, timeout: false }}
        onChange={vi.fn()}
        onMode={onMode}
      />
    );
    fireEvent.click(
      screen.getByRole("radio", { name: "Until an event happens" })
    );
    expect(onMode).toHaveBeenCalledWith("until_event");
  });

  it("says an empty Did it path ends the journey, and holds the ceiling", () => {
    wrap(
      <WaitStepFields
        data={{
          mode: "until_event",
          waitFor: "passport_completed",
          seconds: 91 * 86400,
        }}
        issues={[serverIssue("WAIT_EVENT_MISSING", "data.waitFor")]}
        outlets={{ matched: false, timeout: true }}
        onChange={vi.fn()}
        onMode={vi.fn()}
      />
    );
    expect(screen.getByText(/the journey ends for them there/)).toBeTruthy();
    expect(screen.getByText(/can last at most 90 days/)).toBeTruthy();
    expect(screen.getByText("WAIT_EVENT_MISSING message")).toBeTruthy();
  });
});

describe("BranchStepFields", () => {
  const catalog = { events: [], fields: [] };

  it("shows a legacy rule read-only and converts it on request", () => {
    const onChange = vi.fn();
    wrap(
      <BranchStepFields
        paths={[
          {
            id: "r1",
            kind: "legacy",
            field: "tier",
            operator: "eq",
            value: "gold",
            target: "",
          },
        ]}
        steps={[]}
        fallback=""
        catalog={catalog}
        issues={{ byPath: [], node: [] }}
        onChange={onChange}
        onAdd={vi.fn()}
        onFallback={vi.fn()}
      />
    );
    expect(screen.getByText("tier eq gold")).toBeTruthy();
    // A branch of only old rules keeps the runtime's own fallback.
    expect(screen.getByText("Not set")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Convert/ }));
    expect(onChange.mock.calls[0][0][0]).toMatchObject({
      kind: "condition",
      condition: { kind: "field", key: "tier", op: "eq", value: "gold" },
    });
  });

  it("puts a target issue on its path and offers Everyone else", () => {
    wrap(
      <BranchStepFields
        paths={[
          {
            id: "p1",
            kind: "condition",
            label: "VIP",
            condition: { kind: "field", key: "points", op: "gte", value: 1 },
            target: "",
          },
        ]}
        steps={[]}
        fallback=""
        catalog={catalog}
        issues={{
          byPath: [
            {
              condition: [],
              target: [
                {
                  severity: "error",
                  code: "BRANCH_TARGET_MISSING",
                  message: "Needs a target",
                  path: "",
                },
              ],
              path: [],
            },
          ],
          node: [],
        }}
        onChange={vi.fn()}
        onAdd={vi.fn()}
        onFallback={vi.fn()}
      />
    );
    expect(screen.getByText("Needs a target")).toBeTruthy();
    expect(screen.getByText("The No path")).toBeTruthy();
    expect(screen.getByText("Everyone else")).toBeTruthy();
  });
});
