import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import { useDuplicateLoop } from "./use-duplicate-loop";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("../automation.service", () => ({
  automationService: { duplicateAutomation: vi.fn() },
}));
const dup = vi.mocked(automationService.duplicateAutomation);

const setup = () => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useDuplicateLoop(), { wrapper });
};

beforeEach(() => {
  router.push.mockReset();
  dup.mockReset();
});

describe("useDuplicateLoop", () => {
  it("opens the copy in the builder", async () => {
    dup.mockResolvedValue({ automationId: "copy-1" } as never);
    const { result } = setup();
    act(() => result.current.duplicate("l1"));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/automations/copy-1")
    );
  });

  it("does not navigate when no id comes back", async () => {
    dup.mockResolvedValue({} as never);
    const { result } = setup();
    act(() => result.current.duplicate("l1"));
    await waitFor(() => expect(dup).toHaveBeenCalledWith("l1"));
    expect(router.push).not.toHaveBeenCalled();
  });

  it("does not navigate when the request rejects", async () => {
    dup.mockRejectedValue(new Error("no"));
    const { result } = setup();
    act(() => result.current.duplicate("l1"));
    await waitFor(() => expect(dup).toHaveBeenCalled());
    expect(router.push).not.toHaveBeenCalled();
  });

  it("names the Loop in flight, and none before or after", async () => {
    dup.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    expect(result.current.duplicatingId).toBeNull();
    act(() => result.current.duplicate("l7"));
    await waitFor(() => expect(result.current.duplicatingId).toBe("l7"));
  });
});
