import { act, renderHook, waitFor } from "@testing-library/react";
import type { FormEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { useFeeRateEditor } from "./use-fee-rate-editor";

const submitEvent = () =>
  ({ preventDefault: vi.fn() }) as unknown as FormEvent & {
    preventDefault: ReturnType<typeof vi.fn>;
  };

function setup(feeBps?: number, onSave = vi.fn().mockResolvedValue(undefined)) {
  const hook = renderHook(() => useFeeRateEditor({ feeBps, onSave }));
  return { ...hook, onSave };
}

describe("useFeeRateEditor", () => {
  it("starts closed with an empty draft", () => {
    const { result } = setup(30);
    expect(result.current.editing).toBe(false);
    expect(result.current.draft).toBe("");
    expect(result.current.error).toBeUndefined();
  });

  it("opens seeded with the saved rate as a percent", () => {
    const { result } = setup(30);
    act(() => result.current.start());
    expect(result.current.editing).toBe(true);
    expect(result.current.draft).toBe("0.3");
  });

  it("opens empty when no rate is saved, and keeps a real 0 as 0", () => {
    const unset = setup(undefined);
    act(() => unset.result.current.start());
    expect(unset.result.current.draft).toBe("");

    const zero = setup(0);
    act(() => zero.result.current.start());
    expect(zero.result.current.draft).toBe("0");
  });

  it("saves integer bps and closes on success", async () => {
    const { result, onSave } = setup();
    act(() => result.current.start());
    act(() => result.current.change("0.5"));
    const event = submitEvent();
    await act(async () => result.current.submit(event));
    expect(event.preventDefault).toHaveBeenCalled();
    expect(onSave).toHaveBeenCalledWith(50);
    expect(result.current.editing).toBe(false);
  });

  it("clears the rate by saving undefined for an empty draft", async () => {
    const { result, onSave } = setup(30);
    act(() => result.current.start());
    act(() => result.current.change(""));
    await act(async () => result.current.submit(submitEvent()));
    expect(onSave).toHaveBeenCalledWith(undefined);
  });

  it("shows the validation error and does not save a bad draft", async () => {
    const { result, onSave } = setup();
    act(() => result.current.start());
    act(() => result.current.change("abc"));
    await act(async () => result.current.submit(submitEvent()));
    expect(onSave).not.toHaveBeenCalled();
    expect(result.current.error).toBe("Enter a number between 0 and 100");
    expect(result.current.editing).toBe(true);
  });

  it("rejects more than 100 percent and too many decimals", async () => {
    const { result, onSave } = setup();
    act(() => result.current.start());
    act(() => result.current.change("100.5"));
    await act(async () => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Enter a number between 0 and 100");
    act(() => result.current.change("0.123"));
    await act(async () => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Use at most 2 decimal places (0.01%)");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("clears the error as soon as the draft changes", async () => {
    const { result } = setup();
    act(() => result.current.start());
    act(() => result.current.change("x"));
    await act(async () => result.current.submit(submitEvent()));
    expect(result.current.error).toBeDefined();
    act(() => result.current.change("1"));
    expect(result.current.error).toBeUndefined();
  });

  it("keeps the editor open, without an error, when the save rejects", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("down"));
    const { result } = setup(undefined, onSave);
    act(() => result.current.start());
    act(() => result.current.change("1"));
    await act(async () => result.current.submit(submitEvent()));
    expect(onSave).toHaveBeenCalledWith(100);
    expect(result.current.editing).toBe(true);
    expect(result.current.draft).toBe("1");
    expect(result.current.error).toBeUndefined();
  });

  it("cancel closes without saving, and reopening starts fresh", () => {
    const { result, onSave } = setup(30);
    act(() => result.current.start());
    act(() => result.current.change("9"));
    act(() => result.current.cancel());
    expect(result.current.editing).toBe(false);
    expect(onSave).not.toHaveBeenCalled();
    act(() => result.current.start());
    expect(result.current.draft).toBe("0.3");
  });

  it("ignores cancel while a save is in flight, then closes when it lands", async () => {
    let finish: () => void = () => undefined;
    const onSave = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    const { result } = setup(undefined, onSave);
    act(() => result.current.start());
    act(() => result.current.change("1"));
    act(() => {
      result.current.submit(submitEvent());
    });
    await waitFor(() => expect(result.current.pending).toBe(true));

    act(() => result.current.cancel());
    expect(result.current.editing).toBe(true);

    await act(async () => finish());
    expect(result.current.editing).toBe(false);
    expect(result.current.pending).toBe(false);
  });

  it("can be cancelled again after a failed save", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("down"));
    const { result } = setup(undefined, onSave);
    act(() => result.current.start());
    act(() => result.current.change("1"));
    await act(async () => result.current.submit(submitEvent()));
    expect(result.current.pending).toBe(false);

    act(() => result.current.cancel());
    expect(result.current.editing).toBe(false);
  });

  it("submitting while closed does nothing", async () => {
    const { result, onSave } = setup(30);
    await act(async () => result.current.submit(submitEvent()));
    expect(onSave).not.toHaveBeenCalled();
  });
});
