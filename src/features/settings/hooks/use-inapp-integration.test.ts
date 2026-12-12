import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useInAppIntegration } from "./use-inapp-integration";

const m = vi.hoisted(() => ({
  data: {
    orgId: "org_1" as string | null,
    statusQuery: {
      isLoading: false,
      isError: false,
      isSuccess: true,
    },
    originsQuery: { isLoading: false, isError: false },
    status: {
      publishableKeys: {} as { production?: string; test?: string },
      sessionCount: 2 as number | null,
    },
    origins: [] as { id: string }[],
  },
  mutations: {
    addOrigin: { mutate: vi.fn(), isPending: false },
    removeOrigin: { mutate: vi.fn(), isPending: false },
  },
  testPush: { mutate: vi.fn(), isPending: false },
  identity: {
    statusQuery: {
      data: undefined as unknown,
      isLoading: false,
      isError: false,
    },
    rotate: {
      mutate: vi.fn(),
      isPending: false,
      variables: undefined as string | undefined,
    },
    revealed: null as unknown,
    dismissRevealed: vi.fn(),
  },
  copy: { copied: null as string | null, copy: vi.fn() },
}));

vi.mock("./use-inapp-settings-data", () => ({
  useInAppSettingsData: () => m.data,
}));
vi.mock("./use-inapp-settings-mutations", () => ({
  useInAppOriginMutations: () => m.mutations,
  useInAppTestPushMutation: () => m.testPush,
}));
vi.mock("./use-inapp-identity-secret", () => ({
  useInAppIdentitySecret: () => m.identity,
}));
vi.mock("./use-inapp-settings-copy", () => ({
  useInAppCopy: () => m.copy,
}));

const configured = {
  production: { configured: true, hint: "abcd", rotatedAt: null },
  development: { configured: false, hint: null, rotatedAt: null },
};

beforeEach(() => {
  vi.clearAllMocks();
  m.data.orgId = "org_1";
  m.data.statusQuery = { isLoading: false, isError: false, isSuccess: true };
  m.data.status = { publishableKeys: {}, sessionCount: 2 };
  m.data.origins = [];
  m.mutations.addOrigin.isPending = false;
  m.identity.statusQuery = {
    data: undefined,
    isLoading: false,
    isError: false,
  };
  m.identity.rotate = {
    mutate: vi.fn(),
    isPending: false,
    variables: undefined,
  };
  m.identity.revealed = null;
});

describe("useInAppIntegration", () => {
  it("flags missing keys only after a successful read with none", () => {
    const { result, rerender } = renderHook(() => useInAppIntegration());
    expect(result.current.keys.hasKeys).toBe(false);
    expect(result.current.keys.showMissingNotice).toBe(true);

    m.data.statusQuery = { isLoading: true, isError: false, isSuccess: false };
    rerender();
    expect(result.current.keys.showMissingNotice).toBe(false);

    m.data.statusQuery = { isLoading: false, isError: true, isSuccess: false };
    rerender();
    expect(result.current.keys.showMissingNotice).toBe(false);
    expect(result.current.keys.isError).toBe(true);
  });

  it("sees keys in either environment", () => {
    m.data.status = {
      publishableKeys: { test: "pk_test_1" },
      sessionCount: null,
    };
    const { result } = renderHook(() => useInAppIntegration());
    expect(result.current.keys.hasKeys).toBe(true);
    expect(result.current.keys.showMissingNotice).toBe(false);
    expect(result.current.session).toEqual({ isLoading: false, count: null });
  });

  it("counts origins and passes through mutation state", () => {
    m.data.origins = [{ id: "a" }, { id: "b" }];
    m.mutations.addOrigin.isPending = true;
    const { result } = renderHook(() => useInAppIntegration());
    expect(result.current.origins.count).toBe(2);
    expect(result.current.origins.isAdding).toBe(true);
    expect(result.current.origins.isRemoving).toBe(false);
  });

  it("runs add/remove/test-push through the mutations with an onSuccess", () => {
    const { result } = renderHook(() => useInAppIntegration());
    const done = vi.fn();
    act(() =>
      result.current.origins.onAdd(
        { origin: "https://a.test", environment: "production" },
        done
      )
    );
    expect(m.mutations.addOrigin.mutate).toHaveBeenCalledWith(
      { origin: "https://a.test", environment: "production" },
      { onSuccess: done }
    );
    act(() => result.current.origins.onRemove("o1"));
    expect(m.mutations.removeOrigin.mutate).toHaveBeenCalledWith("o1");
    const draft = { walletAddress: "0x1" } as never;
    act(() => result.current.testPush.onSend(draft, done));
    expect(m.testPush.mutate).toHaveBeenCalledWith(draft, { onSuccess: done });
  });

  it("toggles one section at a time", () => {
    const { result } = renderHook(() => useInAppIntegration());
    expect(result.current.activePanel).toBeNull();
    act(() => result.current.togglePanel("keys"));
    expect(result.current.activePanel).toBe("keys");
    act(() => result.current.togglePanel("origins"));
    expect(result.current.activePanel).toBe("origins");
    act(() => result.current.togglePanel("origins"));
    expect(result.current.activePanel).toBeNull();
  });

  it("reports the identity secret state and the environment being rotated", () => {
    m.identity.statusQuery = {
      data: configured,
      isLoading: false,
      isError: false,
    };
    m.identity.rotate = {
      mutate: vi.fn(),
      isPending: true,
      variables: "development",
    };
    const { result } = renderHook(() => useInAppIntegration());
    expect(result.current.identity.configured).toBe(true);
    expect(result.current.identity.rotatingEnvironment).toBe("development");

    act(() => result.current.identity.onRotate("production"));
    expect(m.identity.rotate.mutate).toHaveBeenCalledWith("production");
    act(() => result.current.identity.onDismissRevealed());
    expect(m.identity.dismissRevealed).toHaveBeenCalled();
  });

  it("has no rotating environment when idle, and an unknown secret is unconfigured", () => {
    const { result } = renderHook(() => useInAppIntegration());
    expect(result.current.identity.rotatingEnvironment).toBeNull();
    expect(result.current.identity.configured).toBe(false);
  });

  it("exposes a copy handler that forwards to the clipboard hook", () => {
    const { result } = renderHook(() => useInAppIntegration());
    act(() => {
      result.current.onCopy("pk", "pk_live_1");
    });
    expect(m.copy.copy).toHaveBeenCalledWith("pk", "pk_live_1");
  });
});
