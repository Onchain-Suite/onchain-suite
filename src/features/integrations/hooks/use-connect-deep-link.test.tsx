import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useConnectDeepLink } from "./use-connect-deep-link";

const replace = vi.fn();
// Stable, like Next's own router.
const router = { replace };
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/integrations",
  useSearchParams: () => new URLSearchParams(search),
}));

describe("useConnectDeepLink", () => {
  beforeEach(() => {
    replace.mockClear();
  });

  it("opens the app and strips connect from the address, keeping tab", () => {
    search = "tab=sources&connect=slack";
    const { result } = renderHook(() => useConnectDeepLink());
    expect(result.current).toEqual({ tab: "sources", id: "slack" });
    expect(replace).toHaveBeenCalledWith("/integrations?tab=sources", {
      scroll: false,
    });
  });

  it("moves an old tab=apps link to Sources", () => {
    search = "tab=apps&connect=slack";
    const { result } = renderHook(() => useConnectDeepLink());
    expect(result.current).toEqual({ tab: "sources", id: "slack" });
    expect(replace).toHaveBeenCalledWith("/integrations?tab=sources", {
      scroll: false,
    });
  });

  it("infers the tab from the id and writes it to the address", () => {
    search = "connect=hubspot";
    const { result } = renderHook(() => useConnectDeepLink());
    expect(result.current).toEqual({ tab: "migrate", id: "hubspot" });
    expect(replace).toHaveBeenCalledWith("/integrations?tab=migrate", {
      scroll: false,
    });
  });

  it("drops an unknown id quietly and opens nothing", () => {
    search = "tab=sources&connect=myspace";
    const { result } = renderHook(() => useConnectDeepLink());
    expect(result.current).toBeNull();
    expect(replace).toHaveBeenCalledWith("/integrations?tab=sources", {
      scroll: false,
    });
  });

  it("does nothing without a connect param, so a reload does not reopen", () => {
    search = "tab=sources";
    const { result } = renderHook(() => useConnectDeepLink());
    expect(result.current).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });
});
