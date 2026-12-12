import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useEventLeafDraft } from "./use-event-leaf-draft";
import type { EventLeafDraft } from "@/automation/utils/conditions/condition-draft";
import { emptyEventLeaf } from "@/automation/utils/conditions/condition-draft";

const events = [{ value: "signed_up", label: "Signed up" }];
const leafOf = (event: string): EventLeafDraft => ({
  ...emptyEventLeaf(),
  event,
});

const setup = (event = "") => {
  const onChange = vi.fn();
  const hook = renderHook(
    ({ leaf }: { leaf: EventLeafDraft }) =>
      useEventLeafDraft({ leaf, events, onChange }),
    { initialProps: { leaf: leafOf(event) } }
  );
  return { ...hook, onChange };
};

describe("useEventLeafDraft", () => {
  it("starts from the rule's event", () => {
    expect(setup("signed_up").result.current.text).toBe("signed_up");
  });

  it("saves a valid name, lower-cased", () => {
    const { result, onChange } = setup();
    act(() => result.current.typeName("  Signed_Up "));
    expect(result.current.text).toBe("signed_up");
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ event: "signed_up" })
    );
  });

  it("keeps an invalid name in the box with an error and never saves it", () => {
    const { result, onChange } = setup();
    act(() => result.current.typeName("bad name!"));
    expect(result.current.text).toBe("bad name!");
    expect(result.current.check.ok).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not re-save an unchanged name", () => {
    const { result, onChange } = setup("signed_up");
    act(() => result.current.typeName("SIGNED_UP"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("flags a valid name that was never received, not an empty one", () => {
    const { result } = setup();
    expect(result.current.notReceived).toBe(false);
    act(() => result.current.typeName("brand_new"));
    expect(result.current.notReceived).toBe(true);
    act(() => result.current.typeName("signed_up"));
    expect(result.current.notReceived).toBe(false);
  });

  it("follows the rule when it changes from outside", () => {
    const { result, rerender } = setup("a");
    act(() => result.current.typeName("bad name!"));
    rerender({ leaf: leafOf("reloaded") });
    expect(result.current.text).toBe("reloaded");
  });
});
