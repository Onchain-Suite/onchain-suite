import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useExitRules } from "./use-exit-rules";
import type { ConditionNode } from "@/automation/contracts";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import {
  MAX_EXIT_RULES,
  readExitRules,
  writeExitRules,
} from "@/automation/utils/conditions/goal-settings";

const catalog: ConditionCatalog = { events: [], fields: null };
const ev = (event: string): ConditionNode => ({
  kind: "event",
  event,
  op: "happened",
  since: "entry",
});

const setup = (initial: ConditionNode[] = []) => {
  const onChange = vi.fn();
  const settings = writeExitRules({}, initial);
  const hook = renderHook(
    (s: Record<string, unknown>) =>
      useExitRules({ settings: s, onChange, catalog }),
    { initialProps: settings }
  );
  return { ...hook, onChange, settings };
};

describe("useExitRules", () => {
  it("reads the rules and gives each a key", () => {
    const { result } = setup([ev("a"), ev("b")]);
    expect(result.current.rules).toHaveLength(2);
    expect(new Set(result.current.ruleKeys).size).toBe(2);
  });

  it("starts empty for settings with no rules", () => {
    const { result } = setup();
    expect(result.current.rules).toEqual([]);
    expect(result.current.ruleKeys).toEqual([]);
  });

  it("adds a blank rule and a key", () => {
    const { result, onChange, rerender } = setup([ev("a")]);
    act(() => result.current.addRule());
    rerender(onChange.mock.calls[0][0]);
    const written = readExitRules(onChange.mock.calls[0][0]);
    expect(written).toHaveLength(2);
    expect(written[1]).toMatchObject({ kind: "event", event: "" });
    expect(result.current.ruleKeys).toHaveLength(2);
  });

  it("replaces one rule and leaves the others", () => {
    const { result, onChange } = setup([ev("a"), ev("b")]);
    act(() => result.current.setRule(1, ev("z")));
    expect(readExitRules(onChange.mock.calls[0][0])).toEqual([
      ev("a"),
      ev("z"),
    ]);
  });

  it("removing a rule keeps the other rule's key", () => {
    const { result, onChange, rerender } = setup([ev("a"), ev("b")]);
    const [, second] = result.current.ruleKeys;
    act(() => result.current.setRule(0, null));
    const [[next]] = onChange.mock.calls;
    expect(readExitRules(next)).toEqual([ev("b")]);
    rerender(next);
    expect(result.current.ruleKeys).toEqual([second]);
  });

  it("exposes the limit it relies on", () => {
    expect(MAX_EXIT_RULES).toBeGreaterThan(0);
  });
});
