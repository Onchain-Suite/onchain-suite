import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSeededDraft } from "./use-seeded-draft";

interface Source {
  name: string;
}
interface Draft {
  name: string;
}

const seed = (record: Source): Draft => ({ name: record.name });
const EMPTY: Draft = { name: "" };

const setup = (initial: Source | undefined) =>
  renderHook(({ source }) => useSeededDraft(source, seed, EMPTY), {
    initialProps: { source: initial },
  });

describe("useSeededDraft", () => {
  it("is the empty draft until a source exists", () => {
    const { result } = setup(undefined);
    expect(result.current.draft).toEqual(EMPTY);
    expect(result.current.source).toBeUndefined();
  });

  it("seeds from the first source on the same render", () => {
    const { result } = setup({ name: "Acme" });
    expect(result.current.draft).toEqual({ name: "Acme" });
  });

  it("seeds when the source arrives later", () => {
    const { result, rerender } = setup(undefined);
    rerender({ source: { name: "Acme" } });
    expect(result.current.draft).toEqual({ name: "Acme" });
  });

  it("keeps edits across renders while the source is the same object", () => {
    const record = { name: "Acme" };
    const { result, rerender } = setup(record);
    act(() => result.current.setDraft((d) => ({ ...d, name: "Edited" })));
    rerender({ source: record });
    expect(result.current.draft.name).toBe("Edited");
  });

  it("re-seeds, dropping edits, when the source changes identity", () => {
    const { result, rerender } = setup({ name: "Acme" });
    act(() => result.current.setDraft((d) => ({ ...d, name: "Edited" })));
    rerender({ source: { name: "Acme" } });
    expect(result.current.draft.name).toBe("Acme");
  });

  it("keeps the draft when the source goes away again", () => {
    const { result, rerender } = setup({ name: "Acme" });
    act(() => result.current.setDraft((d) => ({ ...d, name: "Edited" })));
    rerender({ source: undefined });
    expect(result.current.draft.name).toBe("Edited");
  });

  it("reset takes the source's values again", () => {
    const { result } = setup({ name: "Acme" });
    act(() => result.current.setDraft((d) => ({ ...d, name: "Edited" })));
    act(() => result.current.reset());
    expect(result.current.draft.name).toBe("Acme");
  });

  it("reset with no source leaves the empty draft alone", () => {
    const { result } = setup(undefined);
    act(() => result.current.reset());
    expect(result.current.draft).toEqual(EMPTY);
  });
});
