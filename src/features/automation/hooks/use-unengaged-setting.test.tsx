import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useUnengagedSetting } from "./use-unengaged-setting";

const get = vi.fn();
const set = vi.fn();
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/automation/automation-sunset.service", () => ({
  automationSunsetService: {
    get: (...a: unknown[]) => get(...a),
    set: (...a: unknown[]) => set(...a),
  },
}));

const setup = (
  automationId?: string,
  settings: Record<string, unknown> = {}
) => {
  const onSettingsChange = vi.fn();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(
    () => useUnengagedSetting({ automationId, settings, onSettingsChange }),
    { wrapper }
  );
  return { ...hook, onSettingsChange };
};

beforeEach(() => {
  get.mockReset();
  set.mockReset();
  vi.mocked(toast.error).mockReset();
});

describe("useUnengagedSetting", () => {
  it("defaults to skipping unengaged contacts", () => {
    expect(setup().result.current.include).toBe(false);
  });

  it("reads the server value for a saved automation", async () => {
    get.mockResolvedValue({ automationId: "a1", sunset: false });
    const { result } = setup("a1");
    await waitFor(() => expect(result.current.include).toBe(true));
  });

  it("turning it off on an unsaved automation only writes the settings", () => {
    const { result, onSettingsChange } = setup(undefined, { sunset: false });
    act(() => result.current.onToggle(false));
    expect(onSettingsChange).toHaveBeenCalledWith({ sunset: true });
    expect(set).not.toHaveBeenCalled();
  });

  it("turning it on asks first, then writes", () => {
    const { result, onSettingsChange } = setup();
    act(() => result.current.onToggle(true));
    expect(result.current.confirmOpen).toBe(true);
    expect(onSettingsChange).not.toHaveBeenCalled();
    act(() => result.current.onConfirm());
    expect(result.current.confirmOpen).toBe(false);
    expect(onSettingsChange).toHaveBeenCalledWith({ sunset: false });
  });

  it("a saved automation saves through the service and mirrors the result", async () => {
    get.mockResolvedValue({ automationId: "a1", sunset: true });
    set.mockResolvedValue({ automationId: "a1", sunset: false });
    const { result, onSettingsChange } = setup("a1", { reentry: "once" });
    await waitFor(() => expect(get).toHaveBeenCalled());
    act(() => result.current.onConfirm());
    await waitFor(() =>
      expect(onSettingsChange).toHaveBeenCalledWith({
        reentry: "once",
        sunset: false,
      })
    );
    expect(set).toHaveBeenCalledWith("a1", false);
  });

  it("toasts and leaves the settings alone when the save rejects", async () => {
    get.mockResolvedValue({ automationId: "a1", sunset: true });
    set.mockRejectedValue(new Error("no"));
    const { result, onSettingsChange } = setup("a1");
    act(() => result.current.onConfirm());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't save that setting. Try again."
      )
    );
    expect(onSettingsChange).not.toHaveBeenCalled();
  });

  it("ignores toggles while a save is in flight", async () => {
    get.mockResolvedValue({ automationId: "a1", sunset: true });
    set.mockReturnValue(new Promise(() => undefined));
    const { result } = setup("a1");
    act(() => result.current.onConfirm());
    await waitFor(() => expect(set).toHaveBeenCalledTimes(1));
    act(() => result.current.onToggle(true));
    expect(result.current.confirmOpen).toBe(false);
  });
});
