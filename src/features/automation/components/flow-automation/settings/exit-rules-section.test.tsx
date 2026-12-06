import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ExitRulesSection } from "./exit-rules-section";
import type { ConditionNode } from "@/automation/contracts";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import type { ExitRuleIssues } from "@/automation/utils/conditions/condition-issues";

const WITH_FIELDS: ConditionCatalog = {
  events: [{ value: "signed_up", label: "Signed up" }],
  fields: [{ key: "plan", label: "Plan", type: "text", options: [] }],
};
const NO_FIELDS: ConditionCatalog = {
  events: WITH_FIELDS.events,
  fields: null,
};
const EMPTY_FIELDS: ConditionCatalog = {
  events: WITH_FIELDS.events,
  fields: [],
};
const NO_ISSUES: ExitRuleIssues = { byRule: [], list: [] };

const ev = (event: string): ConditionNode => ({
  kind: "event",
  event,
  op: "happened",
  since: "entry",
});

interface HarnessProps {
  start: Record<string, unknown>;
  spy: (next: Record<string, unknown>) => void;
  catalog?: ConditionCatalog;
  issues?: ExitRuleIssues;
}

function Harness({
  start,
  spy,
  catalog = WITH_FIELDS,
  issues = NO_ISSUES,
}: HarnessProps) {
  const [settings, setSettings] = useState(start);
  return (
    <ExitRulesSection
      settings={settings}
      catalog={catalog}
      issues={issues}
      onChange={(next) => {
        spy(next);
        setSettings(next);
      }}
    />
  );
}

const setup = (
  start: Record<string, unknown>,
  rest: Partial<HarnessProps> = {}
) => {
  const spy = vi.fn();
  render(<Harness start={start} spy={spy} {...rest} />);
  return spy;
};

const lastCall = (spy: ReturnType<typeof vi.fn>) =>
  spy.mock.calls[spy.mock.calls.length - 1][0] as Record<string, unknown>;

describe("ExitRulesSection", () => {
  it("shows the heading, hint and an add link when there are no rules", () => {
    setup({});
    expect(screen.getByText("Exit rules")).toBeTruthy();
    expect(screen.getByText("(optional)")).toBeTruthy();
    expect(
      screen.getByText(
        "Checked before every step. A contact who matches one leaves the journey and gets nothing more from it."
      )
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Add an exit rule" })
    ).toBeTruthy();
    expect(screen.queryByText("Remove the contact if…")).toBeNull();
  });

  it("adds a field rule when the catalog lists fields, keeping other settings", () => {
    const spy = setup({ reentry: "once" });
    fireEvent.click(screen.getByRole("button", { name: "Add an exit rule" }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith({
      reentry: "once",
      exitRules: [{ kind: "field", key: "", op: "eq" }],
    });
    expect(screen.getByRole("group", { name: "Exit rule 1" })).toBeTruthy();
    expect(screen.getByText("Remove the contact if…")).toBeTruthy();
  });

  it.each([
    ["a null field list", NO_FIELDS],
    ["an empty field list", EMPTY_FIELDS],
  ])("adds an event rule since entry for %s", (_n, catalog) => {
    const spy = setup({}, { catalog });
    fireEvent.click(screen.getByRole("button", { name: "Add an exit rule" }));
    expect(lastCall(spy)).toEqual({
      exitRules: [{ kind: "event", event: "", op: "happened", since: "entry" }],
    });
  });

  it("renders one numbered editor and remove button per rule", () => {
    setup({ exitRules: [ev("a_one"), ev("b_two")] });
    expect(screen.getAllByText("Remove the contact if…")).toHaveLength(2);
    expect(screen.getByRole("group", { name: "Exit rule 1" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Exit rule 2" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Remove exit rule 1" })
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Remove exit rule 2" })
    ).toBeTruthy();
  });

  it("ignores stored entries that are not conditions", () => {
    setup({ exitRules: [ev("a_one"), "junk", 3, null, { nope: true }] });
    expect(screen.getAllByText("Remove the contact if…")).toHaveLength(1);
  });

  it("treats a non-array exitRules as none", () => {
    setup({ exitRules: "x" });
    expect(screen.queryByText("Remove the contact if…")).toBeNull();
  });

  it("editing a rule rewrites only that rule", () => {
    const spy = setup({ keep: 1, exitRules: [ev("a_one"), ev("b_two")] });
    const group = screen.getByRole("group", { name: "Exit rule 2" });
    const input = group.querySelector(
      'input[aria-label="Event name"]'
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "c_three" } });
    expect(lastCall(spy)).toEqual({
      keep: 1,
      exitRules: [ev("a_one"), ev("c_three")],
    });
  });

  it("removing a rule drops it from settings", () => {
    const spy = setup({ keep: 1, exitRules: [ev("a_one"), ev("b_two")] });
    fireEvent.click(screen.getByRole("button", { name: "Remove exit rule 1" }));
    expect(lastCall(spy)).toEqual({ keep: 1, exitRules: [ev("b_two")] });
    expect(screen.getAllByText("Remove the contact if…")).toHaveLength(1);
  });

  it("removing the last rule deletes the exitRules key", () => {
    const spy = setup({ keep: 1, exitRules: [ev("a_one")] });
    fireEvent.click(screen.getByRole("button", { name: "Remove exit rule 1" }));
    const next = lastCall(spy);
    expect(next).toEqual({ keep: 1 });
    expect("exitRules" in next).toBe(false);
  });

  it("emptying a rule through its editor removes it", () => {
    const spy = setup({ exitRules: [ev("a_one")] });
    fireEvent.click(screen.getByRole("button", { name: "Remove rule" }));
    expect("exitRules" in lastCall(spy)).toBe(false);
  });

  it("gives a removed rule's editor state to nobody else", () => {
    setup({ exitRules: [ev("a_one"), ev("b_two")] });
    const second = screen
      .getByRole("group", { name: "Exit rule 2" })
      .querySelector('input[aria-label="Event name"]') as HTMLInputElement;
    fireEvent.change(second, { target: { value: "bad name!" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove exit rule 1" }));
    const only = screen
      .getByRole("group", { name: "Exit rule 1" })
      .querySelector('input[aria-label="Event name"]') as HTMLInputElement;
    expect(only.value).toBe("bad name!");
  });

  it("allows nine rules to add a tenth, then shows the cap instead of the link", () => {
    const nine = Array.from({ length: 9 }, (_, i) => ev(`e_${i}`));
    const spy = setup({ exitRules: nine });
    fireEvent.click(screen.getByRole("button", { name: "Add an exit rule" }));
    expect((lastCall(spy).exitRules as unknown[]).length).toBe(10);
    expect(
      screen.queryByRole("button", { name: "Add an exit rule" })
    ).toBeNull();
    expect(
      screen.getByText("A journey has at most 10 exit rules.")
    ).toBeTruthy();
  });

  it("draws list issues and per-rule issues", () => {
    const issues: ExitRuleIssues = {
      list: [
        {
          severity: "error",
          code: "EXIT_RULES_INVALID",
          message: "List is wrong",
          path: "",
        },
      ],
      byRule: [
        [
          {
            severity: "error",
            code: "X",
            message: "Rule one is wrong",
            path: "",
          },
        ],
      ],
    };
    setup({ exitRules: [ev("a_one"), ev("b_two")] }, { issues });
    expect(screen.getByText("List is wrong")).toBeTruthy();
    expect(screen.getByText("Rule one is wrong")).toBeTruthy();
    expect(screen.getAllByRole("alert")).toHaveLength(2);
  });

  it("draws no issues when there are none", () => {
    setup({ exitRules: [ev("a_one")] });
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
