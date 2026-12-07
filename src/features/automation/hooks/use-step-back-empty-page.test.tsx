import { act, renderHook } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { useLoopsParams } from "./use-loops-params";
import { useStepBackEmptyPage } from "./use-step-back-empty-page";

const setup = (qs: string, empty: boolean) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NuqsTestingAdapter searchParams={qs} hasMemory>
      {children}
    </NuqsTestingAdapter>
  );
  return renderHook(
    ({ e }) => {
      useStepBackEmptyPage(e);
      return useLoopsParams();
    },
    { wrapper, initialProps: { e: empty } }
  );
};

describe("useStepBackEmptyPage", () => {
  it("steps back while the page keeps coming back empty, then stops at 1", async () => {
    const { result } = setup("?page=3", true);
    await act(async () => undefined);
    expect(result.current.page).toBe(1);
  });

  it("stops stepping once the page has rows again", async () => {
    const { result, rerender } = setup("?page=5", true);
    rerender({ e: false });
    await act(async () => undefined);
    expect(result.current.page).toBeGreaterThanOrEqual(1);
    expect(result.current.page).toBeLessThan(5);
    const settled = result.current.page;
    await act(async () => undefined);
    expect(result.current.page).toBe(settled);
  });

  it("does nothing while the page has rows", async () => {
    const { result } = setup("?page=3", false);
    await act(async () => undefined);
    expect(result.current.page).toBe(3);
  });

  it("never goes below page 1", async () => {
    const { result } = setup("", true);
    await act(async () => undefined);
    expect(result.current.page).toBe(1);
  });
});
