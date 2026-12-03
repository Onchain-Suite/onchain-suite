import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConditionEditor } from "./condition-editor";
import type { ConditionNode } from "@/features/automation/contracts/conditions";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";

const catalog: ConditionCatalog = {
  events: [
    { value: "email_opened", label: "Opened an email" },
    { value: "stamp_earned", label: "stamp_earned", hint: "App event" },
  ],
  fields: null,
  supportsConditions: false,
};

const eventRule = (event: string): ConditionNode => ({
  kind: "event",
  event,
  op: "happened",
  since: "entry",
});

describe("ConditionEditor: event rules", () => {
  it("takes a typed event name the workspace has not sent yet, lower-cased", () => {
    const onChange = vi.fn();
    render(
      <ConditionEditor
        label="Goal condition"
        value={eventRule("")}
        onChange={onChange}
        catalog={catalog}
        eventSince="entry"
        allowNotHappened={false}
      />
    );
    fireEvent.change(screen.getByLabelText("Event"), {
      target: { value: "Passport_Completed" },
    });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "event", event: "passport_completed" })
    );
  });

  it("says a valid name has not been received yet, and stays quiet for a known one", () => {
    const { rerender } = render(
      <ConditionEditor
        label="Goal condition"
        value={eventRule("passport_completed")}
        onChange={() => {}}
        catalog={catalog}
      />
    );
    expect(screen.getByText("Not received yet.")).toBeInTheDocument();

    rerender(
      <ConditionEditor
        label="Goal condition"
        value={eventRule("stamp_earned")}
        onChange={() => {}}
        catalog={catalog}
      />
    );
    expect(screen.queryByText("Not received yet.")).not.toBeInTheDocument();
  });

  it("flags a name the backend would reject", () => {
    render(
      <ConditionEditor
        label="Goal condition"
        value={eventRule("passport completed")}
        onChange={() => {}}
        catalog={catalog}
      />
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Use up to 64 letters");
  });

  it("offers only event rules when the backend cannot list fields", () => {
    render(
      <ConditionEditor
        label="Goal condition"
        value={eventRule("stamp_earned")}
        onChange={() => {}}
        catalog={catalog}
      />
    );
    expect(screen.queryByRole("radiogroup", { name: "Rule type" })).toBeNull();
  });
});
