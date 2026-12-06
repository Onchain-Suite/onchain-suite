import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { StepMenu, type StepMenuGroup, type StepMenuItem } from "./step-menu";

const item = (id: string, over: Partial<StepMenuItem> = {}): StepMenuItem => ({
  id,
  label: `Label ${id}`,
  hint: `Hint ${id}`,
  icon: <i data-testid={`icon-${id}`} />,
  ...over,
});

const SMALL: StepMenuGroup[] = [
  { label: "Actions", items: [item("email"), item("push")] },
  { label: "Logic", items: [item("wait", { label: "Wait", hint: "Pause" })] },
];

const MANY = (n: number): StepMenuGroup[] => [
  {
    label: "All",
    items: Array.from({ length: n }, (_, i) => item(`t${i + 1}`)),
  },
];

function setup(
  groups: StepMenuGroup[] = SMALL,
  over: Partial<Parameters<typeof StepMenu>[0]> = {}
) {
  const onPick = vi.fn();
  render(
    <StepMenu
      title="Add a step"
      placeholder="Search steps"
      groups={groups}
      onPick={onPick}
      {...over}
    />
  );
  const input = screen.getByRole("combobox");
  return { onPick, input };
}

const onIndex = () =>
  screen
    .getAllByRole("option")
    .findIndex((o) => o.getAttribute("aria-selected") === "true");

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe("StepMenu", () => {
  it("renders the dialog, search box and every group and option", () => {
    setup();
    expect(screen.getByRole("dialog", { name: "Add a step" })).toBeTruthy();
    expect(screen.getByPlaceholderText("Search steps")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Actions" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Logic" })).toBeTruthy();
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(screen.getByText("Hint email")).toBeTruthy();
    expect(screen.getByTestId("icon-push")).toBeTruthy();
  });

  it("focuses the search box on mount", () => {
    const { input } = setup();
    expect(document.activeElement).toBe(input);
  });

  it("highlights the first option initially", () => {
    setup();
    expect(onIndex()).toBe(0);
  });

  it("with no groups, shows the empty message and no pager", () => {
    setup([]);
    expect(screen.getByText(/Nothing matches/)).toBeTruthy();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("drops groups that have no items", () => {
    setup([{ label: "Empty", items: [] }, ...SMALL]);
    expect(screen.queryByRole("group", { name: "Empty" })).toBeNull();
  });

  it("filters by label, case-insensitively and trimmed", () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: "  WAIT " } });
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: /Wait/ })).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Actions" })).toBeNull();
  });

  it("also matches on the hint", () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: "hint push" } });
    expect(screen.getAllByRole("option")).toHaveLength(1);
  });

  it("shows what matched nothing and picks nothing on Enter", () => {
    const { input, onPick } = setup();
    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.getByText(/Nothing matches/).textContent).toContain("zzz");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onPick).not.toHaveBeenCalled();
  });

  it("resets the highlight to the first match when the query changes", () => {
    const { input } = setup();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(onIndex()).toBe(2);
    fireEvent.change(input, { target: { value: "label" } });
    expect(onIndex()).toBe(0);
  });

  it("picks the clicked option with its id", () => {
    const { onPick } = setup();
    fireEvent.click(screen.getByRole("option", { name: /Label push/ }));
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith("push");
  });

  it("highlights an option on hover", () => {
    setup();
    fireEvent.mouseEnter(screen.getAllByRole("option")[2]);
    expect(onIndex()).toBe(2);
  });

  it("moves with ArrowDown and ArrowUp and clamps at the ends", () => {
    const { input } = setup();
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(onIndex()).toBe(0);
    for (let i = 0; i < 5; i++) fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(onIndex()).toBe(2);
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(onIndex()).toBe(1);
  });

  it("points aria-activedescendant at the highlighted option", () => {
    const { input } = setup();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    const id = input.getAttribute("aria-activedescendant");
    expect(id).toBeTruthy();
    expect(document.getElementById(id as string)).toBe(
      screen.getAllByRole("option")[1]
    );
  });

  it("picks the highlighted option with Enter", () => {
    const { input, onPick } = setup();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onPick).toHaveBeenCalledWith("push");
  });

  it("ignores unrelated keys", () => {
    const { input, onPick } = setup();
    fireEvent.keyDown(input, { key: "a" });
    expect(onPick).not.toHaveBeenCalled();
    expect(onIndex()).toBe(0);
  });

  it("scrolls the highlighted option into view", () => {
    const { input } = setup();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: "nearest",
    });
  });

  describe("a disabled option", () => {
    const groups: StepMenuGroup[] = [
      {
        label: "G",
        items: [item("a", { disabledReason: "Needs a trigger" }), item("b")],
      },
    ];

    it("shows its reason instead of the hint and is disabled", () => {
      setup(groups);
      expect(screen.getByText("Needs a trigger")).toBeTruthy();
      expect(screen.queryByText("Hint a")).toBeNull();
      expect(screen.getByRole("option", { name: /Label a/ })).toBeDisabled();
    });

    it("cannot be picked by click", () => {
      const { onPick } = setup(groups);
      fireEvent.click(screen.getByRole("option", { name: /Label a/ }));
      expect(onPick).not.toHaveBeenCalled();
    });

    it("cannot be picked by Enter while highlighted", () => {
      const { input, onPick } = setup(groups);
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onPick).not.toHaveBeenCalled();
    });
  });

  describe("columns", () => {
    const wide: StepMenuGroup[] = [
      { label: "One", items: ["a", "b", "c", "d"].map((i) => item(i)) },
      { label: "Two", items: ["e", "f", "g"].map((i) => item(i)) },
    ];

    it("ArrowRight and ArrowLeft jump between groups, keeping the row", () => {
      const { input } = setup(wide);
      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(onIndex()).toBe(1);
      fireEvent.keyDown(input, { key: "ArrowRight" });
      expect(onIndex()).toBe(5);
      fireEvent.keyDown(input, { key: "ArrowLeft" });
      expect(onIndex()).toBe(1);
    });

    it("clamps to the last row of a shorter group", () => {
      const { input } = setup(wide);
      for (let i = 0; i < 3; i++)
        fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.keyDown(input, { key: "ArrowRight" });
      expect(onIndex()).toBe(6);
    });

    it("stays put at the first and last group", () => {
      const { input } = setup(wide);
      fireEvent.keyDown(input, { key: "ArrowLeft" });
      expect(onIndex()).toBe(0);
      fireEvent.keyDown(input, { key: "ArrowRight" });
      fireEvent.keyDown(input, { key: "ArrowRight" });
      expect(onIndex()).toBe(4);
    });

    it("does not jump groups when the whole catalogue is small", () => {
      const { input } = setup();
      fireEvent.keyDown(input, { key: "ArrowRight" });
      expect(onIndex()).toBe(0);
    });
  });

  describe("pagination", () => {
    it("does not page when the list fits one page", () => {
      setup(MANY(6), { paginate: true });
      expect(screen.queryByLabelText("Next page")).toBeNull();
      expect(screen.getAllByRole("option")).toHaveLength(6);
    });

    it("ignores paginate false and shows everything", () => {
      setup(MANY(14));
      expect(screen.queryByLabelText("Next page")).toBeNull();
      expect(screen.getAllByRole("option")).toHaveLength(14);
    });

    it("shows six per page with a range counter", () => {
      setup(MANY(14), { paginate: true });
      expect(screen.getAllByRole("option")).toHaveLength(6);
      expect(screen.getByText("1-6 of 14")).toBeTruthy();
      expect(screen.getByLabelText("Previous page")).toBeDisabled();
      expect(screen.getByLabelText("Next page")).not.toBeDisabled();
    });

    it("steps pages with the buttons and disables at the last page", () => {
      setup(MANY(14), { paginate: true });
      fireEvent.click(screen.getByLabelText("Next page"));
      expect(screen.getByText("7-12 of 14")).toBeTruthy();
      expect(screen.getByRole("option", { name: /Label t7/ })).toBeTruthy();
      fireEvent.click(screen.getByLabelText("Next page"));
      expect(screen.getByText("13-14 of 14")).toBeTruthy();
      expect(screen.getAllByRole("option")).toHaveLength(2);
      expect(screen.getByLabelText("Next page")).toBeDisabled();
      fireEvent.click(screen.getByLabelText("Previous page"));
      expect(screen.getByText("7-12 of 14")).toBeTruthy();
    });

    it("moves the highlight to the first option of the new page", () => {
      const { input, onPick } = setup(MANY(14), { paginate: true });
      fireEvent.click(screen.getByLabelText("Next page"));
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onPick).toHaveBeenCalledWith("t7");
    });

    it("ArrowRight and ArrowLeft step whole pages", () => {
      const { input } = setup(MANY(14), { paginate: true });
      fireEvent.keyDown(input, { key: "ArrowRight" });
      expect(screen.getByText("7-12 of 14")).toBeTruthy();
      fireEvent.keyDown(input, { key: "ArrowRight" });
      fireEvent.keyDown(input, { key: "ArrowRight" });
      expect(screen.getByText("13-14 of 14")).toBeTruthy();
      fireEvent.keyDown(input, { key: "ArrowLeft" });
      expect(screen.getByText("7-12 of 14")).toBeTruthy();
    });

    it("ArrowDown past the page edge turns the page", () => {
      const { input } = setup(MANY(14), { paginate: true });
      for (let i = 0; i < 6; i++)
        fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(screen.getByText("7-12 of 14")).toBeTruthy();
    });

    it("filtering down to one page removes the pager", () => {
      const { input } = setup(MANY(14), { paginate: true });
      fireEvent.change(input, { target: { value: "t1" } });
      // t1, t10 to t14 match: six items, one page.
      expect(screen.getAllByRole("option")).toHaveLength(6);
      expect(screen.queryByLabelText("Next page")).toBeNull();
    });

    it("hides group headers that have nothing on the current page", () => {
      const groups: StepMenuGroup[] = [
        {
          label: "First",
          items: ["a", "b", "c", "d", "e", "f"].map((i) => item(i)),
        },
        { label: "Second", items: ["g", "h"].map((i) => item(i)) },
      ];
      setup(groups, { paginate: true });
      expect(screen.getByRole("group", { name: "First" })).toBeTruthy();
      expect(screen.queryByRole("group", { name: "Second" })).toBeNull();
      fireEvent.click(screen.getByLabelText("Next page"));
      expect(screen.queryByRole("group", { name: "First" })).toBeNull();
      expect(screen.getByRole("group", { name: "Second" })).toBeTruthy();
    });
  });
});
