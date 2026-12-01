import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EventLeafFields } from "./event-leaf-fields";
import {
  draftToCondition,
  type EventLeafDraft,
} from "@/features/automation/utils/conditions/condition-draft";

/*
 * Regression: the event rule only offered built-ins plus events the workspace
 * had already received, so a goal on `stamp_earned` could not be set up
 * before the first one arrived. A typed name is valid, as the backend says.
 */

const blank: EventLeafDraft = {
  id: "l1",
  kind: "event",
  event: "",
  op: "happened",
  since: "entry",
  sinceDays: "7",
  where: [],
};

const catalog = [{ value: "list_joined", label: "Joined a list" }];

const renderLeaf = (leaf: EventLeafDraft = blank) => {
  const onChange = vi.fn();
  render(
    <EventLeafFields
      leaf={leaf}
      events={catalog}
      onChange={onChange}
      eventSince="entry"
      allowNotHappened
    />
  );
  return { onChange, input: screen.getByLabelText("Event name") };
};

describe("EventLeafFields: a typed event name", () => {
  it("takes a name the workspace has not received yet", () => {
    const { onChange, input } = renderLeaf();
    fireEvent.change(input, { target: { value: "stamp_earned" } });

    const next = onChange.mock.lastCall?.[0] as EventLeafDraft;
    expect(next.event).toBe("stamp_earned");
    expect(
      draftToCondition({ mode: "all", rows: [next] }, () => undefined).node
    ).toEqual({
      kind: "event",
      event: "stamp_earned",
      op: "happened",
      since: "entry",
    });
  });

  it("lower-cases it, as the backend does", () => {
    const { onChange, input } = renderLeaf();
    fireEvent.change(input, { target: { value: "Stamp_Earned" } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ event: "stamp_earned" })
    );
  });

  it("says a name not received yet is fine", () => {
    renderLeaf({ ...blank, event: "stamp_earned" });
    expect(screen.getByText("Not received yet")).toBeTruthy();
  });

  it("does not say so for a catalog event", () => {
    renderLeaf({ ...blank, event: "list_joined" });
    expect(screen.queryByText("Not received yet")).toBeNull();
  });

  it("shows an error for an invalid name and does not save it", () => {
    const { onChange, input } = renderLeaf();
    fireEvent.change(input, { target: { value: "stamp earned!" } });
    expect(screen.getByRole("alert").textContent).toMatch(/letters, numbers/);
    expect(onChange).not.toHaveBeenCalled();
  });
});
