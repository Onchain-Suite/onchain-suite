import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ConditionEditor, type ConditionEditorProps } from "./condition-editor";
import type { ConditionNode } from "@/automation/contracts";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import type { ConditionIssue } from "@/automation/utils/conditions/condition-issues";

const CATALOG: ConditionCatalog = {
  events: [{ value: "signed_up", label: "Signed up" }],
  fields: [{ key: "plan", label: "Plan", type: "text", options: [] }],
};
const NO_FIELDS: ConditionCatalog = { events: CATALOG.events, fields: null };

const EVENT: ConditionNode = {
  kind: "event",
  event: "signed_up",
  op: "happened",
  since: "entry",
};
const FIELD: ConditionNode = {
  kind: "field",
  key: "plan",
  op: "eq",
  value: "pro",
};

interface HarnessProps extends Partial<ConditionEditorProps> {
  start: ConditionNode | null;
  spy: (next: ConditionNode | null) => void;
}

/** Holds the wire value the way a parent would, and reports every emission. */
function Harness({ start, spy, ...rest }: HarnessProps) {
  const [value, setValue] = useState<ConditionNode | null>(start);
  return (
    <ConditionEditor
      label="Test condition"
      catalog={CATALOG}
      {...rest}
      value={value}
      onChange={(next) => {
        spy(next);
        setValue(next);
      }}
    />
  );
}

const setup = (
  start: ConditionNode | null,
  rest: Partial<ConditionEditorProps> = {}
) => {
  const spy = vi.fn();
  render(<Harness start={start} spy={spy} {...rest} />);
  return spy;
};

const last = (spy: ReturnType<typeof vi.fn>) =>
  spy.mock.calls[spy.mock.calls.length - 1][0] as ConditionNode | null;

describe("ConditionEditor", () => {
  it("is a labelled group with no rows and one add button when empty", () => {
    setup(null);
    expect(screen.getByRole("group", { name: "Test condition" })).toBeTruthy();
    expect(
      screen.queryAllByRole("button", { name: "Remove rule" })
    ).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Add a rule" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add a group" })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Match" })).toBeNull();
  });

  it("adds an event rule first when both kinds are offered, emitting a bare leaf", () => {
    const spy = setup(null);
    fireEvent.click(screen.getByRole("button", { name: "Add a rule" }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(last(spy)).toEqual({
      kind: "event",
      event: "",
      op: "happened",
      since: "entry",
    });
    expect(screen.getByRole("button", { name: "Add a group" })).toBeTruthy();
  });

  it("adds a field rule first when only fields are offered", () => {
    const spy = setup(null, { kinds: ["field", "event"] });
    fireEvent.click(screen.getByRole("button", { name: "Add a rule" }));
    expect(last(spy)).toEqual({ kind: "field", key: "", op: "eq" });
  });

  it("starts event rules in the days window when eventSince is days", () => {
    const spy = setup(null, { eventSince: "days" });
    fireEvent.click(screen.getByRole("button", { name: "Add a rule" }));
    expect(last(spy)).toEqual({
      kind: "event",
      event: "",
      op: "happened",
      since: { days: 7 },
    });
    expect(screen.getByText("in the last")).toBeTruthy();
  });

  it("offers only the event kind when the catalog has no fields", () => {
    const spy = setup(EVENT, { catalog: NO_FIELDS });
    expect(screen.queryByRole("radiogroup", { name: "Rule type" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add a rule" }));
    expect((last(spy) as { all: ConditionNode[] }).all[1]).toMatchObject({
      kind: "event",
    });
  });

  it("shows the rule type switch only when two kinds are offered", () => {
    setup(EVENT);
    const kinds = screen.getByRole("radiogroup", { name: "Rule type" });
    expect(
      within(kinds)
        .getByRole("radio", { name: "An event" })
        .getAttribute("aria-checked")
    ).toBe("true");
    expect(
      within(kinds)
        .getByRole("radio", { name: "A field" })
        .getAttribute("aria-checked")
    ).toBe("false");
  });

  it("switches a rule kind and keeps it a single bare leaf", () => {
    const spy = setup(EVENT);
    fireEvent.click(screen.getByRole("radio", { name: "A field" }));
    expect(last(spy)).toEqual({ kind: "field", key: "", op: "eq" });
    fireEvent.click(screen.getByRole("radio", { name: "An event" }));
    expect(last(spy)).toEqual({
      kind: "event",
      event: "",
      op: "happened",
      since: "entry",
    });
  });

  it("clicking the kind that is already selected emits nothing", () => {
    const spy = setup(EVENT);
    fireEvent.click(screen.getByRole("radio", { name: "An event" }));
    expect(spy).not.toHaveBeenCalled();
  });

  it("renders an existing event rule with its name", () => {
    setup(EVENT);
    expect(
      (screen.getByLabelText("Event name") as HTMLInputElement).value
    ).toBe("signed_up");
  });

  it("typing a valid event name emits it lowercased and trimmed", () => {
    const spy = setup(EVENT);
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "  Checkout_Done " },
    });
    expect(last(spy)).toEqual({ ...EVENT, event: "checkout_done" });
  });

  it("an invalid event name stays in the box with an error and emits nothing", () => {
    const spy = setup(EVENT);
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "bad name!" },
    });
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(
      "Use letters, numbers, _ . : or -, up to 64 characters."
    );
  });

  it("flags an event the org has not received yet", () => {
    setup({ ...EVENT, event: "never_seen" });
    expect(screen.getByText("Not received yet")).toBeTruthy();
  });

  it("does not flag a received event", () => {
    setup(EVENT);
    expect(screen.queryByText("Not received yet")).toBeNull();
  });

  it("emits the day count as typed, in the days window", () => {
    const spy = setup({ ...EVENT, since: { days: 7 } });
    fireEvent.change(screen.getByLabelText("Number of days"), {
      target: { value: "14" },
    });
    expect(last(spy)).toMatchObject({ since: { days: 14 } });
  });

  it("an unreadable day count goes out as 0", () => {
    const spy = setup({ ...EVENT, since: { days: 7 } });
    fireEvent.change(screen.getByLabelText("Number of days"), {
      target: { value: "" },
    });
    expect(last(spy)).toMatchObject({ since: { days: 0 } });
  });

  it("renders a field rule value and emits value edits", () => {
    const spy = setup(FIELD);
    const value = screen.getByLabelText("Value") as HTMLInputElement;
    expect(value.value).toBe("pro");
    fireEvent.change(value, { target: { value: "team" } });
    expect(last(spy)).toEqual({
      kind: "field",
      key: "plan",
      op: "eq",
      value: "team",
    });
  });

  it("a blank field value is left off the wire node", () => {
    const spy = setup(FIELD);
    fireEvent.change(screen.getByLabelText("Value"), {
      target: { value: "  " },
    });
    expect(last(spy)).toEqual({ kind: "field", key: "plan", op: "eq" });
  });

  it("removing the last rule emits null", () => {
    const spy = setup(EVENT);
    fireEvent.click(screen.getByRole("button", { name: "Remove rule" }));
    expect(spy).toHaveBeenCalledWith(null);
    expect(screen.queryByRole("button", { name: "Remove rule" })).toBeNull();
  });

  it("two rules become an all group with the Match switch", () => {
    const spy = setup(EVENT);
    fireEvent.click(screen.getByRole("button", { name: "Add a rule" }));
    expect(last(spy)).toEqual({
      all: [
        EVENT,
        { kind: "event", event: "", op: "happened", since: "entry" },
      ],
    });
    const match = screen.getByRole("radiogroup", { name: "Match" });
    expect(
      within(match)
        .getByRole("radio", { name: "All of these" })
        .getAttribute("aria-checked")
    ).toBe("true");
  });

  it("switching Match to any wraps the rules in any", () => {
    const spy = setup({ all: [EVENT, FIELD] });
    fireEvent.click(screen.getByRole("radio", { name: "Any of these" }));
    expect(last(spy)).toEqual({ any: [EVENT, FIELD] });
  });

  it("loads an any group with Any selected", () => {
    setup({ any: [EVENT, FIELD] });
    const match = screen.getByRole("radiogroup", { name: "Match" });
    expect(
      within(match)
        .getByRole("radio", { name: "Any of these" })
        .getAttribute("aria-checked")
    ).toBe("true");
  });

  it("removing one of two rules leaves a bare leaf", () => {
    const spy = setup({ all: [EVENT, FIELD] });
    fireEvent.click(screen.getAllByRole("button", { name: "Remove rule" })[0]);
    expect(last(spy)).toEqual(FIELD);
  });

  it("adds a group that flips the mode and holds one fresh rule", () => {
    const spy = setup(EVENT);
    fireEvent.click(screen.getByRole("button", { name: "Add a group" }));
    expect(last(spy)).toEqual({
      all: [
        EVENT,
        { any: [{ kind: "event", event: "", op: "happened", since: "entry" }] },
      ],
    });
    expect(
      screen.getByRole("radiogroup", { name: "Group match" })
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Add a rule to this group" })
    ).toBeTruthy();
  });

  it("hides Add a group when groups are not allowed", () => {
    setup(EVENT, { allowGroups: false });
    expect(screen.queryByRole("button", { name: "Add a group" })).toBeNull();
  });

  it("changes a group's own mode and adds a rule inside it", () => {
    const spy = setup({ all: [EVENT, { any: [FIELD, FIELD] }] });
    fireEvent.click(
      screen.getByRole("radio", { name: "All of these", checked: false })
    );
    expect(last(spy)).toEqual({ all: [EVENT, { all: [FIELD, FIELD] }] });
    fireEvent.click(
      screen.getByRole("button", { name: "Add a rule to this group" })
    );
    const group = (last(spy) as { all: ConditionNode[] }).all[1] as {
      all: ConditionNode[];
    };
    expect(group.all).toHaveLength(3);
  });

  it("removes a whole group", () => {
    const spy = setup({ all: [EVENT, { any: [FIELD, FIELD] }] });
    fireEvent.click(screen.getByRole("button", { name: "Remove group" }));
    expect(last(spy)).toEqual(EVENT);
  });

  it("removing the last rule in a group drops the empty group", () => {
    const spy = setup({ all: [EVENT, { any: [FIELD] }] });
    const buttons = screen.getAllByRole("button", { name: "Remove rule" });
    fireEvent.click(buttons[buttons.length - 1]);
    expect(last(spy)).toEqual(EVENT);
  });

  it("stops offering adds at 20 rules and says so", () => {
    const rules = Array.from({ length: 20 }, () => FIELD);
    setup({ all: rules });
    expect(screen.queryByRole("button", { name: "Add a rule" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a group" })).toBeNull();
    expect(
      screen.getByText("A condition holds at most 20 rules.")
    ).toBeTruthy();
  });

  it("offers adds at 19 rules", () => {
    setup({ all: Array.from({ length: 19 }, () => FIELD) });
    expect(screen.getByRole("button", { name: "Add a rule" })).toBeTruthy();
  });

  it("draws an error under its rule as an alert and a warning without a role", () => {
    const issues: ConditionIssue[] = [
      { severity: "error", code: "E", message: "Pick an event", path: "" },
      { severity: "warning", code: "W", message: "Heads up", path: "" },
    ];
    setup(EVENT, { issues });
    expect(screen.getByRole("alert").textContent).toBe("Pick an event");
    expect(screen.getByText("Heads up").getAttribute("role")).toBeNull();
  });

  it("draws an issue for a row that does not exist as unassigned", () => {
    const issues: ConditionIssue[] = [
      {
        severity: "error",
        code: "E",
        message: "Orphan problem",
        path: "all[9]",
      },
    ];
    setup(EVENT, { issues });
    expect(screen.getByText("Orphan problem")).toBeTruthy();
  });

  it("keeps half-typed rows when its own edit comes back as the value", () => {
    const spy = setup(EVENT);
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "bad name!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add a rule" }));
    expect(
      (screen.getAllByLabelText("Event name")[0] as HTMLInputElement).value
    ).toBe("bad name!");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("rebuilds from a value changed from outside", () => {
    const spy = vi.fn();
    const props = { label: "L", catalog: CATALOG, onChange: spy };
    const { rerender } = render(<ConditionEditor {...props} value={EVENT} />);
    rerender(<ConditionEditor {...props} value={{ all: [FIELD, FIELD] }} />);
    expect(screen.getAllByRole("button", { name: "Remove rule" })).toHaveLength(
      2
    );
    rerender(<ConditionEditor {...props} value={null} />);
    expect(
      screen.queryAllByRole("button", { name: "Remove rule" })
    ).toHaveLength(0);
    expect(spy).not.toHaveBeenCalled();
  });
});
