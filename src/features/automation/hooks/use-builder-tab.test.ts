import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useBuilderTab } from "./use-builder-tab";

let search = "";
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search),
}));

describe("useBuilderTab", () => {
  beforeEach(() => {
    search = "";
  });

  it("opens on the builder by default", () => {
    const { result } = renderHook(() => useBuilderTab(false));
    expect(result.current[0]).toBe("builder");
  });

  it("opens on Stats for a shared link to filtered entries", () => {
    search = "emailKind=company&event=purchase";
    const { result } = renderHook(() => useBuilderTab(false));
    expect(result.current[0]).toBe("stats");
  });

  it("ignores query params that are not entry filters", () => {
    search = "utm_source=newsletter";
    const { result } = renderHook(() => useBuilderTab(false));
    expect(result.current[0]).toBe("builder");
  });

  it("keeps a new flow on the builder: it has no stats yet", () => {
    search = "emailKind=company";
    const { result } = renderHook(() => useBuilderTab(true));
    expect(result.current[0]).toBe("builder");
  });

  it("switches tab when asked", () => {
    const { result } = renderHook(() => useBuilderTab(false));
    act(() => result.current[1]("stats"));
    expect(result.current[0]).toBe("stats");
  });
});
