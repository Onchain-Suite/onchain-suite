import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  smsA2pQueries,
  useSmsRegistrationStatus,
} from "./use-sms-registration-status";
import { connectionsService } from "@/integrations";

vi.mock("@/integrations/connections.service", () => ({
  connectionsService: { smsA2pStatus: vi.fn(), smsA2pRefresh: vi.fn() },
}));
const org = vi.hoisted(() => ({ id: "org_1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: org.id }),
}));
const toastMock = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMock }));

const status = vi.mocked(connectionsService.smsA2pStatus);
const refresh = vi.mocked(connectionsService.smsA2pRefresh);

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: 0 } } })}
  >
    {children}
  </QueryClientProvider>
);

const base = {
  available: true,
  stage: null,
  hint: null,
  brandType: null,
  lastError: null,
  updatedAt: null,
  completedAt: null,
};

describe("useSmsRegistrationStatus", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org_1";
  });

  it("includes the org id in the key", () => {
    expect(smsA2pQueries.status("a").queryKey).not.toEqual(
      smsA2pQueries.status("b").queryKey
    );
  });

  it("does not fetch without an organization", () => {
    org.id = null;
    const { result } = renderHook(() => useSmsRegistrationStatus(), {
      wrapper,
    });
    expect(result.current.status).toBeUndefined();
    expect(status).not.toHaveBeenCalled();
  });

  it("leaves status undefined when the request fails", async () => {
    status.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useSmsRegistrationStatus(), {
      wrapper,
    });
    await waitFor(() => expect(status).toHaveBeenCalled());
    expect(result.current.status).toBeUndefined();
  });

  it("writes the refreshed status into the cache", async () => {
    status.mockResolvedValue(base);
    refresh.mockResolvedValue({ ...base, stage: "COMPLETE" });
    const { result } = renderHook(() => useSmsRegistrationStatus(), {
      wrapper,
    });
    await waitFor(() => expect(result.current.status).toEqual(base));
    await act(async () => result.current.refresh.mutate());
    await waitFor(() => expect(result.current.status?.stage).toBe("COMPLETE"));
  });

  it("toasts the error message, or a fallback for non-errors", async () => {
    refresh.mockRejectedValueOnce(new Error("Nope"));
    status.mockResolvedValue(base);
    const { result } = renderHook(() => useSmsRegistrationStatus(), {
      wrapper,
    });
    await act(async () => result.current.refresh.mutate());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Nope"));
    refresh.mockRejectedValueOnce("weird");
    await act(async () => result.current.refresh.mutate());
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Couldn't check now.")
    );
  });
});
