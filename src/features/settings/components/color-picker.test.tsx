import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ColorPicker from "./color-picker";

const PRESETS = [
  "#10b981",
  "#6366f1",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#14b8a6",
  "#f43f5e",
  "#3b82f6",
];

const NAMED_BUTTONS = new Set(["Cancel", "Save color", "Close"]);

const presetButtons = () =>
  screen
    .getAllByRole("button")
    .filter((b) => !NAMED_BUTTONS.has(b.textContent?.trim() ?? ""));

const hexInput = () => screen.getByRole("textbox") as HTMLInputElement;
const colorInput = (container: HTMLElement = document.body) =>
  container.querySelector('input[type="color"]') as HTMLInputElement;

interface Props {
  open?: boolean;
  type?: "primary" | "secondary";
  defaultColor?: string;
  onColorChange?: (color: string) => void;
}

function setup(props: Props = {}) {
  const onOpenChange = vi.fn();
  const { onColorChange } = props;
  render(
    <ColorPicker
      open={props.open ?? true}
      onOpenChange={onOpenChange}
      type={props.type ?? "primary"}
      defaultColor={props.defaultColor}
      onColorChange={onColorChange}
    />
  );
  return { onOpenChange };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ColorPicker: rendering", () => {
  it("renders nothing while closed", () => {
    setup({ open: false });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("names the dialog after the color type", () => {
    setup({ type: "secondary" });
    expect(screen.getByText("Choose secondary color")).toBeTruthy();
    expect(screen.getByText("Select a color for your brand")).toBeTruthy();
  });

  it("starts at black when no default color is given", () => {
    setup();
    expect(hexInput().value).toBe("#000000");
    expect(colorInput().value).toBe("#000000");
  });

  it("starts at the default color", () => {
    setup({ defaultColor: "#abcdef" });
    expect(hexInput().value).toBe("#abcdef");
    expect(colorInput().value).toBe("#abcdef");
  });

  it("shows the eight presets in order", () => {
    setup();
    const swatches = presetButtons();
    expect(swatches).toHaveLength(8);
    const colors = swatches.map((b) => b.style.backgroundColor);
    const expected = PRESETS.map((hex) => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = hex;
      return probe.style.backgroundColor;
    });
    expect(colors).toEqual(expected);
  });
});

describe("ColorPicker: choosing a color", () => {
  it("follows typing in the hex field", () => {
    setup();
    fireEvent.change(hexInput(), { target: { value: "#123456" } });
    expect(hexInput().value).toBe("#123456");
    expect(colorInput().value).toBe("#123456");
  });

  it("follows the native color input", () => {
    setup();
    fireEvent.change(colorInput(), { target: { value: "#654321" } });
    expect(hexInput().value).toBe("#654321");
  });

  it("takes a preset color when it is clicked", () => {
    setup();
    fireEvent.click(presetButtons()[1]);
    expect(hexInput().value).toBe("#6366f1");
    fireEvent.click(presetButtons()[7]);
    expect(hexInput().value).toBe("#3b82f6");
  });
});

describe("ColorPicker: cancel", () => {
  it("closes without reporting a color", () => {
    const onColorChange = vi.fn();
    const { onOpenChange } = setup({ onColorChange });
    fireEvent.change(hexInput(), { target: { value: "#111111" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onColorChange).not.toHaveBeenCalled();
  });
});

describe("ColorPicker: save", () => {
  it("waits one second, then reports the color and closes", async () => {
    const onColorChange = vi.fn();
    const { onOpenChange } = setup({ onColorChange });
    fireEvent.click(presetButtons()[0]);
    fireEvent.click(screen.getByRole("button", { name: "Save color" }));

    expect(
      (screen.getByRole("button", { name: "Save color" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(999);
    });
    expect(onColorChange).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(onColorChange).toHaveBeenCalledTimes(1);
    expect(onColorChange).toHaveBeenCalledWith("#10b981");
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(
      (screen.getByRole("button", { name: "Save color" }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
  });

  it("reports the typed color, not the default", async () => {
    const onColorChange = vi.fn();
    setup({ onColorChange, defaultColor: "#222222" });
    fireEvent.change(hexInput(), { target: { value: "#333333" } });
    fireEvent.click(screen.getByRole("button", { name: "Save color" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(onColorChange).toHaveBeenCalledWith("#333333");
  });

  it("still closes when no color callback is given", async () => {
    const { onOpenChange } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Save color" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("reports the default color when nothing was changed", async () => {
    const onColorChange = vi.fn();
    setup({ onColorChange });
    fireEvent.click(screen.getByRole("button", { name: "Save color" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(onColorChange).toHaveBeenCalledWith("#000000");
  });

  it("reports whatever text is typed, with no validation", async () => {
    const onColorChange = vi.fn();
    setup({ onColorChange });
    fireEvent.change(hexInput(), { target: { value: "not a color" } });
    fireEvent.click(screen.getByRole("button", { name: "Save color" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(onColorChange).toHaveBeenCalledWith("not a color");
  });
});
