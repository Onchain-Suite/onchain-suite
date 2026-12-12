import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { EventFilterFields } from "./event-filter-fields";
import type { EventWhere } from "@/automation/contracts";

const gold: EventWhere = { path: "stamp.tier", op: "eq", value: "gold" };

/** A parent that accepts every change, like the step panel does. */
interface HarnessProps {
  initial: EventWhere[];
  onChange: (next: EventWhere[]) => void;
}

function Harness({ initial, onChange }: HarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <EventFilterFields
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

const pickOp = (rowIndex: number, label: string) => {
  const row = screen.getAllByText("where")[rowIndex]
    .parentElement as HTMLElement;
  fireEvent.click(within(row).getByRole("button", { expanded: false }));
  fireEvent.click(screen.getByRole("option", { name: label }));
};

describe("EventFilterFields", () => {
  it("renders nothing but the add link for an empty list", () => {
    render(<EventFilterFields value={[]} onChange={vi.fn()} />);
    expect(screen.queryByLabelText("Payload path")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Add a filter on the event" })
    ).toBeTruthy();
  });

  it("uses a custom add label", () => {
    render(
      <EventFilterFields
        value={[]}
        onChange={vi.fn()}
        addLabel="Add a property filter"
      />
    );
    expect(
      screen.getByRole("button", { name: "Add a property filter" })
    ).toBeTruthy();
  });

  it("shows the stored filters as rows", () => {
    render(
      <EventFilterFields
        value={[gold, { path: "n", op: "in", value: ["a", "b"] }]}
        onChange={vi.fn()}
      />
    );
    const paths = screen.getAllByLabelText(
      "Payload path"
    ) as HTMLInputElement[];
    expect(paths.map((p) => p.value)).toEqual(["stamp.tier", "n"]);
    const values = screen.getAllByLabelText(
      "Filter value"
    ) as HTMLInputElement[];
    expect(values.map((v) => v.value)).toEqual(["gold", "a, b"]);
    expect(screen.getByText("is")).toBeTruthy();
    expect(screen.getByText("is one of")).toBeTruthy();
  });

  it("adds a blank row on screen but emits only the real filters", () => {
    const onChange = vi.fn();
    render(<EventFilterFields value={[gold]} onChange={onChange} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Add a filter on the event" })
    );
    expect(onChange).toHaveBeenCalledWith([gold]);
    expect(screen.getAllByLabelText("Payload path")).toHaveLength(2);
  });

  it("emits an empty list when the only row is still blank", () => {
    const onChange = vi.fn();
    render(<EventFilterFields value={[]} onChange={onChange} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Add a filter on the event" })
    );
    expect(onChange).toHaveBeenCalledWith([]);
    expect(screen.getAllByLabelText("Payload path")).toHaveLength(1);
  });

  it("emits the trimmed path and value as a typed filter", () => {
    const onChange = vi.fn();
    render(<Harness initial={[]} onChange={onChange} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Add a filter on the event" })
    );
    fireEvent.change(screen.getByLabelText("Payload path"), {
      target: { value: " stamp.tier " },
    });
    expect(onChange).toHaveBeenLastCalledWith([
      { path: "stamp.tier", op: "eq" },
    ]);
    fireEvent.change(screen.getByLabelText("Filter value"), {
      target: { value: "gold" },
    });
    expect(onChange).toHaveBeenLastCalledWith([
      { path: "stamp.tier", op: "eq", value: "gold" },
    ]);
  });

  it("keeps a half-typed row on screen while the stored list is unchanged", () => {
    const onChange = vi.fn();
    render(<Harness initial={[]} onChange={onChange} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Add a filter on the event" })
    );
    fireEvent.change(screen.getByLabelText("Filter value"), {
      target: { value: "gold" },
    });
    expect(
      (screen.getByLabelText("Filter value") as HTMLInputElement).value
    ).toBe("gold");
  });

  it("splits a list operator value into an array", () => {
    const onChange = vi.fn();
    render(
      <Harness
        initial={[{ path: "tier", op: "in", value: ["gold"] }]}
        onChange={onChange}
      />
    );
    fireEvent.change(screen.getByLabelText("Filter value"), {
      target: { value: "gold, silver" },
    });
    expect(onChange).toHaveBeenLastCalledWith([
      { path: "tier", op: "in", value: ["gold", "silver"] },
    ]);
  });

  it("hides the value box and drops the value for the is set operator", () => {
    const onChange = vi.fn();
    render(<Harness initial={[gold]} onChange={onChange} />);
    pickOp(0, "is set");
    expect(onChange).toHaveBeenLastCalledWith([
      { path: "stamp.tier", op: "exists" },
    ]);
    expect(screen.queryByLabelText("Filter value")).toBeNull();
  });

  it("emits a number for a numeric operator", () => {
    const onChange = vi.fn();
    render(<Harness initial={[gold]} onChange={onChange} />);
    pickOp(0, "is at least");
    fireEvent.change(screen.getByLabelText("Filter value"), {
      target: { value: "5" },
    });
    expect(onChange).toHaveBeenLastCalledWith([
      { path: "stamp.tier", op: "gte", value: 5 },
    ]);
  });

  it("removes a row and emits the rest", () => {
    const onChange = vi.fn();
    const other: EventWhere = { path: "x", op: "eq", value: "1" };
    render(<Harness initial={[gold, other]} onChange={onChange} />);
    fireEvent.click(
      screen.getAllByRole("button", { name: "Remove filter" })[0]
    );
    expect(onChange).toHaveBeenCalledWith([other]);
    expect(screen.getAllByLabelText("Payload path")).toHaveLength(1);
  });

  it("reverts a row to the stored list when the parent does not accept the change", () => {
    render(<EventFilterFields value={[gold]} onChange={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Filter value"), {
      target: { value: "silver" },
    });
    expect(
      (screen.getByLabelText("Filter value") as HTMLInputElement).value
    ).toBe("gold");
  });

  it("follows a changed stored list", () => {
    const { rerender } = render(
      <EventFilterFields value={[gold]} onChange={vi.fn()} />
    );
    rerender(
      <EventFilterFields
        value={[{ path: "other", op: "eq", value: "z" }]}
        onChange={vi.fn()}
      />
    );
    expect(
      (screen.getByLabelText("Payload path") as HTMLInputElement).value
    ).toBe("other");
  });

  it("stops offering to add at ten filters", () => {
    const ten = Array.from({ length: 10 }, (_, i) => ({
      path: `p${i}`,
      op: "eq" as const,
      value: "v",
    }));
    render(<EventFilterFields value={ten} onChange={vi.fn()} />);
    expect(
      screen.queryByRole("button", { name: "Add a filter on the event" })
    ).toBeNull();
  });
});
