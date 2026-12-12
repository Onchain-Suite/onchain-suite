import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useColorPicker } from "./use-color-picker";
import { COLOR_PICKER_COPY } from "@/settings/constants/color-picker";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

beforeEach(() => vi.clearAllMocks());

describe("useColorPicker", () => {
  it("starts at black without a default and follows setColor", () => {
    const { result } = renderHook(() =>
      useColorPicker({ onOpenChange: vi.fn() })
    );
    expect(result.current.color).toBe("#000000");
    act(() => result.current.setColor("#123456"));
    expect(result.current.color).toBe("#123456");
  });

  it("starts at the default color", () => {
    const { result } = renderHook(() =>
      useColorPicker({ defaultColor: "#abcdef", onOpenChange: vi.fn() })
    );
    expect(result.current.color).toBe("#abcdef");
  });

  it("cancel closes without reporting a color", () => {
    const onColorChange = vi.fn();
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useColorPicker({ onColorChange, onOpenChange })
    );
    act(() => result.current.cancel());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onColorChange).not.toHaveBeenCalled();
  });

  // Changed on purpose (was: "save waits a second, then reports the color and
  // closes"): the artificial one-second delay is gone, and the reported color
  // is normalised to uppercase #RRGGBB.
  it("save reports the normalised color right away and closes", async () => {
    const onColorChange = vi.fn();
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useColorPicker({ onColorChange, onOpenChange })
    );
    act(() => result.current.setColor("#10b981"));

    await act(async () => {
      await result.current.save();
    });

    expect(onColorChange).toHaveBeenCalledWith("#10B981");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.saving).toBe(false);
  });

  it("still closes when there is no color callback", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useColorPicker({ onOpenChange }));
    await act(async () => {
      await result.current.save();
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("expands a 3 digit color and accepts a missing #", async () => {
    const onColorChange = vi.fn();
    const { result } = renderHook(() =>
      useColorPicker({ onColorChange, onOpenChange: vi.fn() })
    );
    act(() => result.current.setColor("abc"));
    expect(result.current.error).toBeUndefined();
    expect(result.current.swatch).toBe("#aabbcc");

    await act(async () => {
      await result.current.save();
    });
    expect(onColorChange).toHaveBeenCalledWith("#AABBCC");
  });

  it.each(["", "   ", "#abcd", "#12345", "#1234567", "#ggg", "not a color"])(
    "rejects %j: error shown, nothing reported, dialog stays open",
    async (text) => {
      const onColorChange = vi.fn();
      const onOpenChange = vi.fn();
      const { result } = renderHook(() =>
        useColorPicker({
          defaultColor: "#abcdef",
          onColorChange,
          onOpenChange,
        })
      );
      act(() => result.current.setColor(text));

      expect(result.current.error).toBe(COLOR_PICKER_COPY.invalid);
      // The native input keeps showing the saved color, not junk.
      expect(result.current.swatch).toBe("#abcdef");
      await act(async () => {
        await result.current.save();
      });

      expect(onColorChange).not.toHaveBeenCalled();
      expect(onOpenChange).not.toHaveBeenCalled();
    }
  );

  it("toasts the error and stays open when the callback throws", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useColorPicker({
        onColorChange: () => {
          throw new Error("Nope");
        },
        onOpenChange,
      })
    );

    await act(async () => {
      await result.current.save();
    });

    expect(toast.error).toHaveBeenCalledWith("Nope");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(result.current.saving).toBe(false);
  });

  it("toasts a generic message when an async callback rejects without an Error", async () => {
    const { result } = renderHook(() =>
      useColorPicker({
        onColorChange: () => Promise.reject("bad"),
        onOpenChange: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.save();
    });

    expect(toast.error).toHaveBeenCalledWith("Couldn't save the color");
  });

  it("does not throw when it unmounts mid-save", async () => {
    let finish: () => void = () => undefined;
    const onOpenChange = vi.fn();
    const { result, unmount } = renderHook(() =>
      useColorPicker({
        onColorChange: () =>
          new Promise<void>((resolve) => {
            finish = resolve;
          }),
        onOpenChange,
      })
    );
    let saved!: Promise<void>;
    act(() => {
      saved = result.current.save();
    });
    unmount();

    finish();
    await expect(saved).resolves.toBeUndefined();
  });
});
