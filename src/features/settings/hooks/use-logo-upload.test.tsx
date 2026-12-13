import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import axios, { AxiosError, type AxiosResponse } from "axios";
import type { ChangeEvent, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MAX_LOGO_FILE_SIZE } from "../constants/logo-upload";
import { useLogoUpload } from "./use-logo-upload";

const { toast, session } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  session: { data: null as unknown },
}));

vi.mock("sonner", () => ({ toast }));
vi.mock("@/lib/auth-client", () => ({
  authClient: { useSession: () => ({ data: session.data }) },
}));

const png = (name = "logo.png") => new File(["x"], name, { type: "image/png" });
const pick = (file?: File) =>
  ({
    target: { files: file ? [file] : [] },
  }) as unknown as ChangeEvent<HTMLInputElement>;

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const setup = (over: { onUploaded?: () => void | Promise<void> } = {}) => {
  const onOpenChange = vi.fn();
  const hook = renderHook(
    () =>
      useLogoUpload({
        logoType: "primary",
        onOpenChange,
        onUploaded: over.onUploaded,
      }),
    { wrapper }
  );
  return { ...hook, onOpenChange };
};

beforeEach(() => {
  vi.useFakeTimers();
  toast.success.mockReset();
  toast.error.mockReset();
  session.data = { session: { activeOrganizationId: "org-1" } };
  client = new QueryClient();
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useLogoUpload: picking a file", () => {
  it("keeps a valid file and exposes a preview", () => {
    const { result } = setup();
    act(() => result.current.selectFile(pick(png())));
    expect(result.current.file?.name).toBe("logo.png");
    expect(result.current.previewUrl).toBe("blob:preview");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("ignores an empty selection", () => {
    const { result } = setup();
    act(() => result.current.selectFile(pick()));
    expect(result.current.file).toBeNull();
  });

  it("rejects a wrong type with a toast and keeps no file", () => {
    const { result } = setup();
    act(() => result.current.selectFile(pick(png("a.gif"))));
    expect(result.current.file).toBeNull();
    expect(toast.error).toHaveBeenCalledWith(
      "Logos must be an SVG, PNG, or JPG file."
    );
  });

  it("rejects a file over 100MB", () => {
    const { result } = setup();
    const big = png();
    Object.defineProperty(big, "size", { value: MAX_LOGO_FILE_SIZE + 1 });
    act(() => result.current.selectFile(pick(big)));
    expect(result.current.file).toBeNull();
    expect(toast.error).toHaveBeenCalledWith("File size exceeds 100MB limit");
  });
});

describe("useLogoUpload: uploading", () => {
  it("does nothing without a file", async () => {
    const post = vi.spyOn(axios, "post");
    const { result } = setup();
    await act(() => result.current.upload());
    expect(post).not.toHaveBeenCalled();
    expect(result.current.saving).toBe(false);
  });

  it("posts the file, merges branding, then closes after the delay", async () => {
    const post = vi
      .spyOn(axios, "post")
      .mockImplementation(async (_url, _body, config) => {
        config?.onUploadProgress?.({ loaded: 1, total: 4 } as never);
        return { data: { url: "/uploads/logo.png" } } as AxiosResponse;
      });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const onUploaded = vi.fn();
    const { result, onOpenChange } = setup({ onUploaded });
    act(() => result.current.selectFile(pick(png())));

    await act(() => result.current.upload());

    expect(post).toHaveBeenCalledWith(
      "/api/upload/logo/primary",
      expect.any(FormData),
      expect.objectContaining({ headers: { "x-org-id": "org-1" } })
    );
    expect(result.current.progress).toBe(25);
    expect(onUploaded).toHaveBeenCalledWith({ url: "/uploads/logo.png" });
    expect(invalidate).toHaveBeenCalled();
    expect(client.getQueryData(["organization", "branding"])).toEqual({
      success: true,
      data: { primaryLogoUrl: "/uploads/logo.png" },
    });
    expect(result.current.success).toBe(true);
    // Changed on purpose (was: saving stayed true for the 1.5s close delay,
    // which kept Cancel disabled): saving is over once the upload succeeds.
    expect(result.current.saving).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1500));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.saving).toBe(false);
    expect(result.current.file).toBeNull();
  });

  it("reports 0% progress, not NaN, for an empty file", async () => {
    vi.spyOn(axios, "post").mockImplementation(async (_url, _body, config) => {
      // No `total` from axios: the hook falls back to the file size, 0 here.
      config?.onUploadProgress?.({ loaded: 0 } as never);
      return { data: {} } as AxiosResponse;
    });
    const { result } = setup();
    act(() =>
      result.current.selectFile(
        pick(new File([], "empty.png", { type: "image/png" }))
      )
    );

    await act(() => result.current.upload());

    expect(result.current.progress).toBe(0);
  });

  it("does not close a dialog that was already unmounted", async () => {
    vi.spyOn(axios, "post").mockResolvedValue({ data: {} } as AxiosResponse);
    const { result, onOpenChange, unmount } = setup();
    act(() => result.current.selectFile(pick(png())));
    await act(() => result.current.upload());
    unmount();
    act(() => vi.advanceTimersByTime(5000));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("asks for an organization when none is active", async () => {
    session.data = null;
    const post = vi.spyOn(axios, "post");
    const { result } = setup();
    act(() => result.current.selectFile(pick(png())));
    await act(() => result.current.upload());
    expect(post).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(
      "No active organization found. Please select an organization."
    );
    expect(result.current.saving).toBe(false);
    expect(result.current.file).not.toBeNull();
  });

  it("ignores a second upload call while one is in flight", async () => {
    let finish: (v: AxiosResponse) => void = () => undefined;
    const post = vi.spyOn(axios, "post").mockReturnValue(
      new Promise<AxiosResponse>((resolve) => {
        finish = resolve;
      })
    );
    const { result } = setup();
    act(() => result.current.selectFile(pick(png())));

    let calls: Array<Promise<void>> = [];
    act(() => {
      calls = [result.current.upload(), result.current.upload()];
    });
    expect(post).toHaveBeenCalledTimes(1);

    await act(async () => {
      finish({ data: {} } as AxiosResponse);
      await Promise.all(calls);
    });
    act(() => vi.advanceTimersByTime(5000));
  });

  it("can upload again after a failed upload", async () => {
    const post = vi
      .spyOn(axios, "post")
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValue({ data: {} } as AxiosResponse);
    const { result } = setup();
    act(() => result.current.selectFile(pick(png())));
    await act(() => result.current.upload());
    await act(() => result.current.upload());
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("shows the API's message when the upload is rejected, and unlocks", async () => {
    vi.spyOn(axios, "post").mockRejectedValue(
      new AxiosError("fail", "ERR", undefined, undefined, {
        status: 413,
        data: { error: "Too large for the plan" },
      } as AxiosResponse)
    );
    const { result, onOpenChange } = setup();
    act(() => result.current.selectFile(pick(png())));
    await act(() => result.current.upload());
    expect(toast.error).toHaveBeenCalledWith("Too large for the plan");
    expect(result.current.saving).toBe(false);
    expect(result.current.success).toBe(false);
    expect(result.current.file).not.toBeNull();
    act(() => vi.advanceTimersByTime(5000));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("treats a failing onUploaded callback as a failed upload", async () => {
    vi.spyOn(axios, "post").mockResolvedValue({ data: {} } as AxiosResponse);
    const { result } = setup({
      onUploaded: () => Promise.reject(new Error("sync failed")),
    });
    act(() => result.current.selectFile(pick(png())));
    await act(() => result.current.upload());
    expect(toast.error).toHaveBeenCalledWith("sync failed");
    expect(result.current.saving).toBe(false);
  });
});

describe("useLogoUpload: cancel", () => {
  it("closes the dialog", () => {
    const { result, onOpenChange } = setup();
    act(() => result.current.cancel());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
