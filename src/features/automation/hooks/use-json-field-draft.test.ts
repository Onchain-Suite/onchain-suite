import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useJsonFieldDraft } from "./use-json-field-draft";
import type { BuilderSchemaField } from "@/automation/utils/builder-schema";

const field = (type: string) =>
  ({
    key: "k",
    label: "L",
    type,
    options: [],
  }) as unknown as BuilderSchemaField;

describe("useJsonFieldDraft", () => {
  it("starts from the stored value, pretty-printed and valid", () => {
    const { result } = renderHook(() =>
      useJsonFieldDraft(field("object"), { a: 1 }, vi.fn())
    );
    expect(result.current.text).toBe('{\n  "a": 1\n}');
    expect(result.current.invalid).toBe(false);
  });

  it("keeps a half-written draft, flags it, and does not apply it", () => {
    const onValue = vi.fn();
    const { result } = renderHook(() =>
      useJsonFieldDraft(field("object"), undefined, onValue)
    );
    act(() => result.current.onType("{"));
    expect(result.current.text).toBe("{");
    expect(result.current.invalid).toBe(true);
    expect(onValue).not.toHaveBeenCalled();
  });

  it("applies parseable JSON and a blank as the empty value of its type", () => {
    const onValue = vi.fn();
    const f = field("array");
    const { result } = renderHook(() =>
      useJsonFieldDraft(f, undefined, onValue)
    );
    act(() => result.current.onType("[1]"));
    expect(onValue).toHaveBeenLastCalledWith(f, [1]);
    act(() => result.current.onType(""));
    expect(onValue).toHaveBeenLastCalledWith(f, []);
  });
});
