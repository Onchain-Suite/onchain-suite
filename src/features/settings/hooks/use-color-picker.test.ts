import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useColorPicker } from "./use-color-picker";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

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

  it("save waits a second, then reports the color and closes", async () => {
    const onColorChange = vi.fn();
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useColorPicker({ onColorChange, onOpenChange })
    );
    act(() => result.current.setColor("#10b981"));

    let saved!: Promise<void>;
    act(() => {
      saved = result.current.save();
    });
    expect(result.current.saving).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(999);
    });
    expect(onColorChange).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
      await saved;
    });
    expect(onColorChange).toHaveBeenCalledWith("#10b981");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.saving).toBe(false);
  });

  it("still closes when there is no color callback", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useColorPicker({ onOpenChange }));
    await act(async () => {
      const saved = result.current.save();
      await vi.advanceTimersByTimeAsync(1000);
      await saved;
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
