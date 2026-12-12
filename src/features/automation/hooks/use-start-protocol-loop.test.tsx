import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import type { ProtocolTemplate } from "../data/protocol-templates";
import { protocolTemplates } from "../data/protocol-templates";
import { useStartProtocolLoop } from "./use-start-protocol-loop";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("../automation.service", () => ({
  automationService: { createAutomation: vi.fn() },
}));
const create = vi.mocked(automationService.createAutomation);
const play = protocolTemplates[0] as ProtocolTemplate;

const setup = () => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useStartProtocolLoop(), { wrapper });
};

beforeEach(() => {
  router.push.mockReset();
  create.mockReset();
  vi.mocked(toast.error).mockReset();
});

describe("useStartProtocolLoop", () => {
  it("creates the draft and opens it", async () => {
    create.mockResolvedValue({ automationId: "a1" } as never);
    const { result } = setup();
    act(() => result.current.start(play));
    expect(result.current.pending).toBe(play.id);
    expect(result.current.busy).toBe(true);
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/automations/a1")
    );
  });

  it("ignores a second start while one is in flight", async () => {
    create.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    act(() => result.current.start(play));
    act(() => result.current.start(play));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
  });

  it("frees the cards and toasts when no id comes back", async () => {
    create.mockResolvedValue({} as never);
    const { result } = setup();
    act(() => result.current.start(play));
    await waitFor(() => expect(result.current.pending).toBeNull());
    expect(toast.error).toHaveBeenCalledWith(
      "The Loop was created, but the builder could not open it."
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("frees the cards and shows the message when create rejects", async () => {
    create.mockRejectedValue(new Error("Quota hit"));
    const { result } = setup();
    act(() => result.current.start(play));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Quota hit"));
    expect(result.current.busy).toBe(false);
  });

  it("uses a generic message for a non-Error rejection", async () => {
    create.mockRejectedValue("x");
    const { result } = setup();
    act(() => result.current.start(play));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't create the Loop")
    );
  });
});
