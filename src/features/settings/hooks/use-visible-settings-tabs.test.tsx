import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useVisibleSettingsTabs } from "./use-visible-settings-tabs";

const { state } = vi.hoisted(() => ({
  state: {
    role: null as string | null,
    approval: undefined as unknown,
    fieldsSupported: false,
    fieldsError: false,
  },
}));

vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: state.role, loading: false }),
}));
vi.mock("@/settings/hooks/use-sending-approval", () => ({
  useSendingApproval: () => ({ data: state.approval }),
}));
vi.mock("@/audience", () => ({
  useContactFields: () => ({
    supported: state.fieldsSupported,
    query: { isError: state.fieldsError },
  }),
}));

const ids = () =>
  renderHook(() => useVisibleSettingsTabs()).result.current.visibleTabs.map(
    (t) => t.id
  );

beforeEach(() => {
  state.role = null;
  state.approval = undefined;
  state.fieldsSupported = false;
  state.fieldsError = false;
});

describe("useVisibleSettingsTabs", () => {
  it("shows only the public tabs while the role is unknown", () => {
    const { result } = renderHook(() => useVisibleSettingsTabs());
    expect(result.current).toMatchObject({
      isOwner: false,
      isAdmin: false,
      showFields: false,
    });
    expect(ids()).not.toContain("billing");
    expect(ids()).not.toContain("audit");
  });

  it("an owner is also an admin; an admin is not an owner", () => {
    state.role = "OWNER";
    expect(
      renderHook(() => useVisibleSettingsTabs()).result.current
    ).toMatchObject({ isOwner: true, isAdmin: true });
    state.role = "ADMIN";
    expect(
      renderHook(() => useVisibleSettingsTabs()).result.current
    ).toMatchObject({ isOwner: false, isAdmin: true });
  });

  it("shows the sending tab only while the approval gate applies", () => {
    state.approval = { requiresApproval: true, grandfathered: false };
    expect(ids()).toContain("sending");
    state.approval = { requiresApproval: true, grandfathered: true };
    expect(ids()).not.toContain("sending");
  });

  it("shows contact fields when supported or when the read failed", () => {
    state.fieldsSupported = true;
    expect(ids()).toContain("fields");
    state.fieldsSupported = false;
    state.fieldsError = true;
    expect(ids()).toContain("fields");
  });

  it("exposes the visible ids as a set", () => {
    state.role = "OWNER";
    const { result } = renderHook(() => useVisibleSettingsTabs());
    expect(result.current.visibleIds.has("billing")).toBe(true);
    expect(result.current.visibleIds.has("fields")).toBe(false);
  });
});
