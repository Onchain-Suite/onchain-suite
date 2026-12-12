import { act, renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAcceptInvite } from "./use-accept-invite";

const { router, auth, acceptInvite } = vi.hoisted(() => ({
  router: { replace: vi.fn(), push: vi.fn() },
  auth: { session: null as unknown, isPending: false },
  acceptInvite: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({ data: auth.session, isPending: auth.isPending }),
}));
vi.mock("@/settings/organization-members.service", () => ({
  OrganizationMembersError: class extends Error {
    status = 0;
  },
  organizationMembersService: { acceptInvite },
}));

const strict = ({ children }: { children: ReactNode }) => (
  <StrictMode>{children}</StrictMode>
);

beforeEach(() => {
  router.replace.mockReset();
  router.push.mockReset();
  acceptInvite.mockReset();
  auth.session = { user: { id: "u1" } };
  auth.isPending = false;
  vi.spyOn(document, "cookie", "set").mockImplementation(() => undefined);
});

describe("useAcceptInvite", () => {
  it("waits on the session without redirecting or accepting", () => {
    auth.isPending = true;
    auth.session = null;
    const { result } = renderHook(() => useAcceptInvite("t1"));
    expect(result.current.state).toEqual({ phase: "checking" });
    expect(router.replace).not.toHaveBeenCalled();
    expect(acceptInvite).not.toHaveBeenCalled();
  });

  it("sends a signed-out visitor to sign in and back to the invite", () => {
    auth.session = null;
    renderHook(() => useAcceptInvite("t 1"));
    expect(router.replace).toHaveBeenCalledWith(
      expect.stringContaining("redirectTo=%2Finvite%2Ft%25201")
    );
    expect(acceptInvite).not.toHaveBeenCalled();
  });

  it("accepts once, then lands on the dashboard (StrictMode safe)", async () => {
    const result = {
      organizationId: "o1",
      organizationName: "Acme",
      role: "ADMIN",
    };
    acceptInvite.mockResolvedValue(result);
    const hook = renderHook(() => useAcceptInvite("t1"), { wrapper: strict });
    await waitFor(() =>
      expect(hook.result.current.state.phase).toBe("success")
    );
    expect(acceptInvite).toHaveBeenCalledTimes(1);
    expect(acceptInvite).toHaveBeenCalledWith("t1");
    expect(hook.result.current.state).toEqual({ phase: "success", result });
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("is accepting while the request is in flight", async () => {
    acceptInvite.mockReturnValue(new Promise(() => undefined));
    const { result } = renderHook(() => useAcceptInvite("t1"));
    await waitFor(() => expect(result.current.state.phase).toBe("accepting"));
  });

  it("maps a rejected accept to a readable error and does not navigate", async () => {
    acceptInvite.mockRejectedValue(new Error("Link already used up"));
    const { result } = renderHook(() => useAcceptInvite("t1"));
    await waitFor(() => expect(result.current.state.phase).toBe("error"));
    expect(result.current.state).toMatchObject({
      title: "Couldn't accept the invite",
      message: "Link already used up",
    });
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("handles a rejection that is not an Error", async () => {
    acceptInvite.mockRejectedValue(undefined);
    const { result } = renderHook(() => useAcceptInvite("t1"));
    await waitFor(() => expect(result.current.state.phase).toBe("error"));
  });

  it("goToDashboard pushes the dashboard route", () => {
    auth.isPending = true;
    const { result } = renderHook(() => useAcceptInvite("t1"));
    act(() => result.current.goToDashboard());
    expect(router.push).toHaveBeenCalledTimes(1);
  });
});
