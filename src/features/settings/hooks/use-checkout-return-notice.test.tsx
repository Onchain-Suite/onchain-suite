import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCheckoutReturnNotice } from "./use-checkout-return-notice";

const nav = vi.hoisted(() => ({
  replace: vi.fn(),
  params: null as URLSearchParams | null,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace }),
  useSearchParams: () => nav.params,
}));
const toast = vi.hoisted(() => ({ message: vi.fn(), success: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

function run(params: URLSearchParams | null) {
  nav.params = params;
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCheckoutReturnNotice(), { wrapper });
}

beforeEach(() => {
  nav.replace.mockClear();
  toast.message.mockClear();
  toast.success.mockClear();
});

describe("useCheckoutReturnNotice", () => {
  it("says nothing when the search params are not there (null)", () => {
    run(null);
    expect(toast.message).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("says nothing for markers it does not know", () => {
    run(new URLSearchParams("checkout=weird&subscription=odd"));
    expect(toast.message).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("says a cancelled checkout charged nothing, once, and cleans the address", () => {
    const { rerender } = run(new URLSearchParams("checkout=canceled"));
    rerender();
    expect(toast.message).toHaveBeenCalledTimes(1);
    expect(nav.replace).toHaveBeenCalledWith("/settings?tab=billing", {
      scroll: false,
    });
  });
});
