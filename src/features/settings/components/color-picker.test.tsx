import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
  onColorChange?: (color: string) => void | Promise<unknown>;
}

function setup(props: Props = {}) {
  const onOpenChange = vi.fn();
  const element = (p: Props) => (
    <ColorPicker
      open={p.open ?? true}
      onOpenChange={onOpenChange}
      type={p.type ?? "primary"}
      defaultColor={p.defaultColor}
      onColorChange={p.onColorChange}
    />
  );
  const { rerender } = render(element(props));
  return {
    onOpenChange,
    /** Re-render with other props (a refetch changing the saved colour). */
    update: (next: Props) => rerender(element({ ...props, ...next })),
  };
}

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

beforeEach(() => {
  vi.clearAllMocks();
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

const saveButton = () =>
  screen.getByRole("button", { name: "Save color" }) as HTMLButtonElement;

describe("ColorPicker: save", () => {
  // Changed on purpose (was: "waits one second, then reports the color and
  // closes"): there is no artificial delay, and the color is reported as
  // uppercase #RRGGBB.
  it("reports the normalised color and closes right away", async () => {
    const onColorChange = vi.fn();
    const { onOpenChange } = setup({ onColorChange });
    fireEvent.click(presetButtons()[0]);
    fireEvent.click(saveButton());

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(onColorChange).toHaveBeenCalledTimes(1);
    expect(onColorChange).toHaveBeenCalledWith("#10B981");
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(saveButton().disabled).toBe(false);
  });

  it("reports the typed color, not the default", async () => {
    const onColorChange = vi.fn();
    setup({ onColorChange, defaultColor: "#222222" });
    fireEvent.change(hexInput(), { target: { value: "#333333" } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(onColorChange).toHaveBeenCalledWith("#333333"));
  });

  it("still closes when no color callback is given", async () => {
    const { onOpenChange } = setup();
    fireEvent.click(saveButton());
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("reports the default color when nothing was changed", async () => {
    const onColorChange = vi.fn();
    setup({ onColorChange });
    fireEvent.click(saveButton());
    await waitFor(() => expect(onColorChange).toHaveBeenCalledWith("#000000"));
  });

  it.each([
    ["without a leading #", "10b981", "#10B981"],
    ["as 3 digits", "#0a9", "#00AA99"],
    ["with surrounding whitespace", "  #abcdef ", "#ABCDEF"],
  ])("accepts a color %s", async (_name, typed, reported) => {
    const onColorChange = vi.fn();
    setup({ onColorChange });
    fireEvent.change(hexInput(), { target: { value: typed } });
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(saveButton());
    await waitFor(() => expect(onColorChange).toHaveBeenCalledWith(reported));
  });

  // Changed on purpose (was: "reports whatever text is typed, with no
  // validation", which expected "not a color" to be reported): text that is
  // not a hex colour shows an inline error and is never reported.
  it.each(["not a color", "", "#abcd", "#12345", "#1234567", "#ggg"])(
    "shows an error and reports nothing for %j",
    (typed) => {
      const onColorChange = vi.fn();
      const { onOpenChange } = setup({ onColorChange });
      fireEvent.change(hexInput(), { target: { value: typed } });

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Enter a valid hex color, like #FF6828."
      );
      expect(hexInput()).toHaveAttribute("aria-invalid", "true");
      expect(saveButton().disabled).toBe(true);
      fireEvent.click(saveButton());
      expect(onColorChange).not.toHaveBeenCalled();
      expect(onOpenChange).not.toHaveBeenCalled();
    }
  );

  it("clears the error once the text is a color again", () => {
    setup();
    fireEvent.change(hexInput(), { target: { value: "zzz" } });
    fireEvent.change(hexInput(), { target: { value: "#abc" } });

    expect(screen.queryByRole("alert")).toBeNull();
    expect(saveButton().disabled).toBe(false);
  });

  it("toasts and stays open when the callback throws", async () => {
    const { onOpenChange } = setup({
      onColorChange: () => {
        throw new Error("Server said no");
      },
    });
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Server said no")
    );
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(saveButton().disabled).toBe(false);
  });
});

describe("ColorPicker: follows the saved color", () => {
  it("opens on the saved color, not a stale first value", () => {
    const { update } = setup({ open: false, defaultColor: "#FF6828" });

    update({ open: true, defaultColor: "#123456" });

    expect(hexInput().value).toBe("#123456");
  });

  it("restarts on the new color when a refetch changes the saved one", () => {
    const { update } = setup({ defaultColor: "#111111" });
    fireEvent.change(hexInput(), { target: { value: "#999999" } });

    update({ defaultColor: "#222222" });

    expect(hexInput().value).toBe("#222222");
  });
});
