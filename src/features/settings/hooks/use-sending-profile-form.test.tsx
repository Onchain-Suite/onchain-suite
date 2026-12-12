import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode, SyntheticEvent } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSendingProfileForm } from "./use-sending-profile-form";
import type { SendingApproval } from "@/settings/contracts";

const { service, toast } = vi.hoisted(() => ({
  service: { update: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/settings/sending-approval.service", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  sendingApprovalService: service,
}));

const approval = (over: Partial<SendingApproval["profile"]> = {}) =>
  ({
    status: "pending",
    missing: [],
    profile: {
      website: null,
      projectType: null,
      optInSource: null,
      sampleDesignId: null,
      hasSampleHtml: false,
      expectedMonthlyVolume: null,
      ...over,
    },
  }) as unknown as SendingApproval;

const setup = (canEdit = true, over = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    () => useSendingProfileForm({ approval: approval(over), canEdit }),
    { wrapper }
  );
};

const submitEvent = () =>
  ({ preventDefault: vi.fn() }) as unknown as SyntheticEvent<HTMLFormElement>;

describe("useSendingProfileForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("seeds the draft from the approval and cannot save an empty draft", () => {
    const { result } = setup(true, { website: "https://a.xyz" });
    expect(result.current.draft.website).toBe("https://a.xyz");
    expect(result.current.draft.sampleMode).toBe("design");
    expect(result.current.canSave).toBe(true);
    const empty = setup();
    expect(empty.result.current.canSave).toBe(false);
  });

  it("reports field errors and blocks saving until fixed", () => {
    const { result } = setup();
    act(() => result.current.setField("website", "not a url"));
    expect(result.current.errors.website).toBeTruthy();
    expect(result.current.canSave).toBe(false);
    act(() => result.current.setField("website", "https://ok.xyz"));
    expect(result.current.errors.website).toBeUndefined();
    expect(result.current.canSave).toBe(true);
  });

  it("never saves without edit rights", () => {
    const { result } = setup(false, { website: "https://a.xyz" });
    const event = submitEvent();
    act(() => result.current.submit(event));
    expect(event.preventDefault).toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
  });

  it("submits only the filled fields and toasts the outcome", async () => {
    service.update.mockResolvedValue({ missing: [] });
    const { result } = setup();
    act(() => result.current.setField("website", "https://ok.xyz"));
    act(() => result.current.submit(submitEvent()));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Sending profile submitted for review."
      )
    );
    expect(service.update).toHaveBeenCalledWith({ website: "https://ok.xyz" });
  });

  it("toasts the error message, or the stringified rejection", async () => {
    service.update.mockRejectedValueOnce(new Error("Denied"));
    const { result } = setup();
    act(() => result.current.setField("website", "https://ok.xyz"));
    act(() => result.current.submit(submitEvent()));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Denied"));

    service.update.mockRejectedValueOnce("weird");
    act(() => result.current.submit(submitEvent()));
    await waitFor(() => expect(toast.error).toHaveBeenLastCalledWith("weird"));
  });
});
