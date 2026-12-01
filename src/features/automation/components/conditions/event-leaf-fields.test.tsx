import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EventLeafFields } from "./event-leaf-fields";
import type { EventLeafDraft } from "@/features/automation/utils/conditions/condition-draft";

const leaf = (since: "entry" | "days"): EventLeafDraft => ({
  id: "l1",
  kind: "event",
  event: "stamp_earned",
  op: "happened",
  since,
  sinceDays: "7",
  where: [],
});

const events = [{ value: "stamp_earned", label: "Stamp earned" }];

describe("EventLeafFields eventSince", () => {
  it('"days" never offers "since they entered" and always shows the day count', () => {
    render(
      <EventLeafFields
        leaf={leaf("days")}
        events={events}
        onChange={vi.fn()}
        eventSince="days"
        allowNotHappened
      />
    );
    expect(screen.queryByText("since they entered")).toBeNull();
    expect(screen.getByLabelText("Number of days")).toBeTruthy();
    expect(screen.getByText("in the last")).toBeTruthy();
  });

  it('"days" moves a stored "entry" rule to days on the first edit', () => {
    const onChange = vi.fn();
    render(
      <EventLeafFields
        leaf={leaf("entry")}
        events={events}
        onChange={onChange}
        eventSince="days"
        allowNotHappened
      />
    );
    fireEvent.change(screen.getByLabelText("Number of days"), {
      target: { value: "30" },
    });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ since: "days", sinceDays: "30" })
    );
  });

  it('"any" still offers the choice and hides the count until days is picked', () => {
    render(
      <EventLeafFields
        leaf={leaf("entry")}
        events={events}
        onChange={vi.fn()}
        eventSince="any"
        allowNotHappened
      />
    );
    expect(screen.getByText("since they entered")).toBeTruthy();
    expect(screen.queryByLabelText("Number of days")).toBeNull();
  });
});
