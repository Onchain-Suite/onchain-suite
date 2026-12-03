import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useOnboardingPersistence } from "./use-onboarding-persistence";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(),
}));

const KEY = "onboarding-progress";
type Data = { company: string };

describe("useOnboardingPersistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replace.mockReset();
  });

  it("restores progress saved by the same account", () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ userId: "u1", step: 3, data: { company: "Acme" } })
    );

    const { result } = renderHook(() => useOnboardingPersistence<Data>("u1"));

    expect(result.current.step).toBe(3);
    expect(result.current.data).toEqual({ company: "Acme" });
  });

  it("does not show another account's answers", () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ userId: "u1", step: 3, data: { company: "Acme" } })
    );

    const { result } = renderHook(() => useOnboardingPersistence<Data>("u2"));

    expect(result.current.data).toEqual({});
    expect(result.current.step).toBe(1);
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    expect(saved).toEqual({ userId: "u2", step: 1, data: {} });
  });

  it("discards progress saved before it was stamped with an account", () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ step: 4, data: { company: "Someone else" } })
    );

    const { result } = renderHook(() => useOnboardingPersistence<Data>("u2"));

    expect(result.current.data).toEqual({});
  });

  it("neither reads nor writes while the session is loading", () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ userId: "u1", step: 3, data: { company: "Acme" } })
    );

    const { result, rerender } = renderHook(
      ({ id }: { id: string | undefined }) =>
        useOnboardingPersistence<Data>(id),
      { initialProps: { id: undefined as string | undefined } }
    );

    expect(result.current.data).toEqual({});
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? "{}").userId).toBe(
      "u1"
    );

    rerender({ id: "u1" });
    expect(result.current.data).toEqual({ company: "Acme" });
  });

  it("saves new answers under the current account", () => {
    const { result } = renderHook(() => useOnboardingPersistence<Data>("u1"));

    act(() => result.current.setData({ company: "Mine" }));

    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    expect(saved).toEqual(
      expect.objectContaining({ userId: "u1", data: { company: "Mine" } })
    );
  });
});
