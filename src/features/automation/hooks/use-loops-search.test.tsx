import { act, renderHook } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useLoopsParams } from "./use-loops-params";
import { useLoopsSearch } from "./use-loops-search";

const setup = (searchParams = "") => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      {children}
    </NuqsTestingAdapter>
  );
  return renderHook(
    () => ({ box: useLoopsSearch(), params: useLoopsParams() }),
    { wrapper }
  );
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useLoopsSearch", () => {
  it("starts from the search in the URL", () => {
    expect(setup("?q=abc").result.current.box.draft).toBe("abc");
  });

  it("shows the draft at once and moves the URL after 350ms, trimmed", () => {
    const { result } = setup();
    act(() => result.current.box.setDraft("  wel"));
    act(() => result.current.box.setDraft("  welcome  "));
    expect(result.current.box.draft).toBe("  welcome  ");
    act(() => {
      vi.advanceTimersByTime(349);
    });
    expect(result.current.params.search).toBe("");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.params.search).toBe("welcome");
  });

  it("clearing the box clears the search", () => {
    const { result } = setup("?q=abc");
    act(() => result.current.box.setDraft("   "));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current.params.search).toBe("");
  });

  it("keeps the page when the draft already matches the URL", () => {
    const { result } = setup("?q=abc&page=3");
    act(() => result.current.box.setDraft("abc "));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current.params.page).toBe(3);
  });

  it("resets the page when the search changes", () => {
    const { result } = setup("?page=3");
    act(() => result.current.box.setDraft("x"));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current.params.page).toBe(1);
  });

  it("fires nothing after unmount", () => {
    const { result, unmount } = setup();
    act(() => result.current.box.setDraft("late"));
    unmount();
    expect(() => vi.advanceTimersByTime(400)).not.toThrow();
  });
});
