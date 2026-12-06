import { fireEvent, render, screen } from "@testing-library/react";
import { forwardRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PropertySelect, type PropertySelectOption } from "./property-select";

vi.mock("motion/react", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  motion: {
    ul: forwardRef<HTMLUListElement, React.HTMLAttributes<HTMLUListElement>>(
      function MockUl({ children, id, role, className }, ref) {
        return (
          <ul ref={ref} id={id} role={role} className={className}>
            {children}
          </ul>
        );
      }
    ),
  },
}));

const OPTIONS: PropertySelectOption[] = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta", hint: "second" },
  { value: "c", label: "Gamma" },
];

function setup(over: Partial<Parameters<typeof PropertySelect>[0]> = {}) {
  const onChange = vi.fn();
  const utils = render(
    <div>
      <PropertySelect
        value="b"
        options={OPTIONS}
        onChange={onChange}
        {...over}
      />
      <span data-testid="outside">outside</span>
    </div>
  );
  const trigger = screen.getByRole("button");
  return { onChange, trigger, ...utils };
}

const activeOption = () =>
  screen
    .getAllByRole("option")
    .findIndex((o) => o.className.includes("bg-primary/10"));

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe("PropertySelect", () => {
  it("shows the label of the selected option, closed by default", () => {
    const { trigger } = setup();
    expect(trigger.textContent).toContain("Beta");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-haspopup")).toBe("listbox");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("shows the default placeholder when the value matches nothing", () => {
    const { trigger } = setup({ value: "zzz" });
    expect(trigger.textContent).toContain("Select…");
  });

  it("shows a custom placeholder for an empty value", () => {
    const { trigger } = setup({ value: "", placeholder: "Pick one" });
    expect(trigger.textContent).toContain("Pick one");
  });

  it("opens on click and lists every option with the hint", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("listbox");
    expect(trigger.getAttribute("aria-controls")).toBe(list.id);
    const options = screen.getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([
      "Alpha",
      "Betasecond",
      "Gamma",
    ]);
  });

  it("marks only the current value as selected", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    expect(
      screen.getAllByRole("option").map((o) => o.getAttribute("aria-selected"))
    ).toEqual(["false", "true", "false"]);
  });

  it("highlights the selected option when opening", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    expect(activeOption()).toBe(1);
  });

  it("highlights the first option when opening with an unknown value", () => {
    const { trigger } = setup({ value: "zzz" });
    fireEvent.click(trigger);
    expect(activeOption()).toBe(0);
  });

  it("toggles closed on a second click", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("scrolls the active option into view", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: "nearest",
    });
  });

  it("commits the clicked option and closes", () => {
    const { trigger, onChange } = setup();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("option", { name: "Gamma" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("c");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("moves the highlight on hover", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    fireEvent.mouseEnter(screen.getAllByRole("option")[2]);
    expect(activeOption()).toBe(2);
  });

  it("shows No options for an empty list", () => {
    const { trigger } = setup({ options: [], value: "" });
    fireEvent.click(trigger);
    expect(screen.getByText("No options")).toBeTruthy();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("opens from the keyboard with Enter, Space or ArrowDown", () => {
    for (const key of ["Enter", " ", "ArrowDown"]) {
      const { trigger, unmount } = setup();
      fireEvent.keyDown(trigger, { key });
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      unmount();
    }
  });

  it("ignores other keys while closed", () => {
    const { trigger } = setup();
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("moves the highlight with the arrow keys and clamps at the ends", () => {
    const { trigger } = setup({ value: "a" });
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    expect(activeOption()).toBe(0);
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(activeOption()).toBe(2);
  });

  it("jumps with Home and End", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "End" });
    expect(activeOption()).toBe(2);
    fireEvent.keyDown(trigger, { key: "Home" });
    expect(activeOption()).toBe(0);
  });

  it("commits the highlighted option with Enter", () => {
    const { trigger, onChange } = setup();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("c");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("commits the highlighted option with Space", () => {
    const { trigger, onChange } = setup();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Home" });
    fireEvent.keyDown(trigger, { key: " " });
    expect(onChange).toHaveBeenCalledWith("a");
  });

  it("commits an option focused directly with Enter", () => {
    const { trigger, onChange } = setup();
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getAllByRole("option")[0], { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("a");
  });

  it("closes with Escape without changing anything", () => {
    const { trigger, onChange } = setup();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("resets the highlight to the selected option after reopening", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "End" });
    fireEvent.keyDown(trigger, { key: "Escape" });
    fireEvent.click(trigger);
    expect(activeOption()).toBe(1);
  });

  it("closes on a mousedown outside", () => {
    const { trigger, onChange } = setup();
    fireEvent.click(trigger);
    fireEvent.mouseDown(screen.getByTestId("outside"));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("stays open on a mousedown inside the menu", () => {
    const { trigger } = setup();
    fireEvent.click(trigger);
    fireEvent.mouseDown(screen.getAllByRole("option")[0]);
    expect(screen.getByRole("listbox")).toBeTruthy();
  });

  it("stops listening for outside clicks once closed", () => {
    const remove = vi.spyOn(document, "removeEventListener");
    const { trigger } = setup();
    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(remove).toHaveBeenCalledWith("mousedown", expect.any(Function));
    remove.mockRestore();
  });

  it("does nothing when disabled", () => {
    const { trigger, onChange } = setup({ disabled: true });
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("applies the class name to the wrapper", () => {
    const { container } = setup({ className: "w-40" });
    expect(container.querySelector(".w-40")).toBeTruthy();
  });
});
