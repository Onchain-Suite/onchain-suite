import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import { useDescribeLoop } from "./use-describe-loop";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("../automation.service", () => ({
  automationService: { describeAutomation: vi.fn(), createAutomation: vi.fn() },
}));
const describeAutomation = vi.mocked(automationService.describeAutomation);
const createAutomation = vi.mocked(automationService.createAutomation);

const setup = () => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useDescribeLoop(), { wrapper });
};

beforeEach(() => {
  router.push.mockReset();
  describeAutomation.mockReset();
  createAutomation.mockReset();
  vi.mocked(toast.error).mockReset();
  describeAutomation.mockResolvedValue({
    name: "Welcome",
    description: "d",
    steps: [],
  } as never);
});

describe("useDescribeLoop", () => {
  it("describes, creates and opens the draft", async () => {
    createAutomation.mockResolvedValue({ automationId: "a9" } as never);
    const { result } = setup();
    act(() => result.current.describe("hello"));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/automations/a9")
    );
    expect(describeAutomation).toHaveBeenCalledWith("hello");
  });

  it("toasts when the draft has no id", async () => {
    createAutomation.mockResolvedValue({} as never);
    const { result } = setup();
    act(() => result.current.describe("hello"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Loop created but could not open the builder."
      )
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("shows the AI error message, and a generic one without a message", async () => {
    describeAutomation.mockRejectedValueOnce(new Error("Too vague"));
    const { result } = setup();
    act(() => result.current.describe("x"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Too vague"));
    describeAutomation.mockRejectedValueOnce("boom");
    act(() => result.current.describe("x"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't turn that into a Loop. Try rephrasing."
      )
    );
  });

  it("is busy while the request runs", async () => {
    describeAutomation.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    act(() => result.current.describe("x"));
    await waitFor(() => expect(result.current.busy).toBe(true));
  });
});
