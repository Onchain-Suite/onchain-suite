import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useChangePlanDialog } from "./use-change-plan-dialog";

vi.mock("@/billing", async () => ({
  ...(await vi.importActual<object>("@/billing")),
  useCurrentPlanSize: () => ({ units: 5000, canChangeInPlace: false }),
}));

function setup() {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return {
    invalidate,
    ...renderHook(() => useChangePlanDialog(), { wrapper }),
  };
}

describe("useChangePlanDialog", () => {
  it("starts closed and opens and closes", () => {
    const { result } = setup();
    expect(result.current.open).toBe(false);
    act(() => result.current.setOpen(true));
    expect(result.current.open).toBe(true);
    act(() => result.current.setOpen(false));
    expect(result.current.open).toBe(false);
  });

  it("refreshes the billing reads and closes when a plan was chosen", () => {
    const { result, invalidate } = setup();
    act(() => result.current.setOpen(true));
    act(() => result.current.onCompleted());
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["billing"] });
    expect(result.current.open).toBe(false);
  });

  it("hands on the current plan size", () => {
    const { result } = setup();
    expect(result.current.current.units).toBe(5000);
  });

  it("keeps onCompleted the same function across renders", () => {
    const { result, rerender } = setup();
    const first = result.current.onCompleted;
    rerender();
    expect(result.current.onCompleted).toBe(first);
  });
});
