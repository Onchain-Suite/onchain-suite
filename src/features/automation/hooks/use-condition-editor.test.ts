import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { useConditionEditor } from "./use-condition-editor";
import type { ConditionNode } from "@/automation/contracts";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import { MAX_CONDITION_LEAVES } from "@/automation/utils/conditions/condition-draft";

const catalog: ConditionCatalog = { events: [], fields: null };
const ev = (event: string): ConditionNode => ({
  kind: "event",
  event,
  op: "happened",
  since: "entry",
});

/** Holds the wire value like a parent would, so edits come back as props. */
const setup = (value: ConditionNode | null, over = {}) => {
  const onChange = vi.fn();
  const hook = renderHook(
    (v: ConditionNode | null) => {
      const [held, setHeld] = useState(v);
      const editor = useConditionEditor({
        value: held,
        onChange: (next) => {
          setHeld(next);
          onChange(next);
        },
        catalog,
        kinds: ["event", "field"],
        eventSince: "any",
        allowNotHappened: true,
        ...over,
      });
      return { editor, setHeld };
    },
    { initialProps: value }
  );
  const result = {
    get current() {
      return hook.result.current.editor;
    },
  };
  return {
    result,
    onChange,
    rerender: (v: ConditionNode | null) =>
      act(() => hook.result.current.setHeld(v)),
  };
};

describe("useConditionEditor", () => {
  it("starts with no rows for no condition", () => {
    const { result } = setup(null);
    expect(result.current.draft.rows).toEqual([]);
    expect(result.current.full).toBe(false);
  });

  it("adds a rule and emits the wire condition", () => {
    const { result, onChange } = setup(null);
    act(() => result.current.addRule());
    expect(result.current.draft.rows).toHaveLength(1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("removing the last rule emits null", () => {
    const { result, onChange } = setup(ev("a"));
    act(() => result.current.removeRow(result.current.draft.rows[0].id));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(result.current.draft.rows).toEqual([]);
  });

  it("offers only the kinds the catalog supports (no field kind without fields)", () => {
    const { result } = setup(null);
    expect(result.current.rowOptions.kinds).toEqual(["event"]);
  });

  it("keeps the draft when the parent echoes our own edit back", () => {
    const { result, onChange, rerender } = setup(null);
    act(() => result.current.addRule());
    const rowId = result.current.draft.rows[0].id;
    rerender(onChange.mock.calls[0][0]);
    expect(result.current.draft.rows[0].id).toBe(rowId);
  });

  it("rebuilds the draft when the value changes from outside", () => {
    const { result, rerender } = setup(ev("a"));
    const before = result.current.draft.rows[0].id;
    rerender(ev("b"));
    expect(result.current.draft.rows[0].id).not.toBe(before);
  });

  it("reports full at the rule limit", () => {
    const rules = Array.from({ length: MAX_CONDITION_LEAVES }, (_, i) =>
      ev(`e${i}`)
    );
    const { result } = setup({ all: rules });
    expect(result.current.full).toBe(true);
  });

  it("adds a group that matches the other way round", () => {
    const { result } = setup(ev("a"));
    act(() => result.current.setMode("any"));
    act(() => result.current.addGroup());
    const last = result.current.draft.rows.at(-1);
    expect(last).toMatchObject({ kind: "group", mode: "all" });
  });
});
