import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCanEditOrgSettings } from "./use-can-edit-org-settings";

const state = vi.hoisted(() => ({ role: null as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: state.role, loading: false }),
}));

describe("useCanEditOrgSettings", () => {
  beforeEach(() => {
    state.role = null;
  });

  it("is true for an owner and an admin", () => {
    state.role = "OWNER";
    expect(renderHook(() => useCanEditOrgSettings()).result.current).toBe(true);
    state.role = "ADMIN";
    expect(renderHook(() => useCanEditOrgSettings()).result.current).toBe(true);
  });

  it("is false for a member and while the role is unknown", () => {
    state.role = "MEMBER";
    expect(renderHook(() => useCanEditOrgSettings()).result.current).toBe(
      false
    );
    state.role = null;
    expect(renderHook(() => useCanEditOrgSettings()).result.current).toBe(
      false
    );
  });
});
