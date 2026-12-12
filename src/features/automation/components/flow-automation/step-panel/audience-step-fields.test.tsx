import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  ListStepFields,
  type ListStepFieldsProps,
  TagStepFields,
  type TagStepFieldsProps,
} from "./audience-step-fields";

const options = [
  { value: "vip", label: "VIP" },
  { value: "new", label: "New" },
  { value: "dao", label: "DAO" },
];

const tagProps = (
  over: Partial<TagStepFieldsProps> = {}
): TagStepFieldsProps => ({
  tags: [],
  options,
  loading: false,
  removing: false,
  creating: false,
  onChange: vi.fn(),
  onCreate: vi.fn(),
  ...over,
});

const listProps = (
  over: Partial<ListStepFieldsProps> = {}
): ListStepFieldsProps => ({
  value: "",
  options,
  loading: false,
  removing: false,
  creating: false,
  onChange: vi.fn(),
  onCreate: vi.fn(),
  ...over,
});

describe("TagStepFields", () => {
  it("offers to add tags with a picker and no chips when none are chosen", () => {
    render(<TagStepFields {...tagProps()} />);
    expect(screen.getByText("Tags to add")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Choose a tag" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Remove / })).toBeNull();
    expect(screen.getByLabelText("Or create a new tag")).toBeTruthy();
  });

  it("shows loading in the picker", () => {
    render(<TagStepFields {...tagProps({ loading: true })} />);
    expect(screen.getByRole("button", { name: "Loading tags…" })).toBeTruthy();
  });

  it("shows chosen tags as chips and leaves them out of the picker", () => {
    render(<TagStepFields {...tagProps({ tags: ["vip"] })} />);
    expect(screen.getByRole("button", { name: "Remove vip" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Choose a tag" }));
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "New",
      "DAO",
    ]);
  });

  it("appends a picked tag", () => {
    const props = tagProps({ tags: ["vip"] });
    render(<TagStepFields {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose a tag" }));
    fireEvent.click(screen.getByRole("option", { name: "New" }));
    expect(props.onChange).toHaveBeenCalledWith(["vip", "new"]);
  });

  it("removes a chip without touching the others", () => {
    const props = tagProps({ tags: ["vip", "new"] });
    render(<TagStepFields {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove vip" }));
    expect(props.onChange).toHaveBeenCalledWith(["new"]);
  });

  it("says No options when every option is already a chip", () => {
    render(<TagStepFields {...tagProps({ tags: ["vip", "new", "dao"] })} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose a tag" }));
    expect(screen.getByText("No options")).toBeTruthy();
  });

  it("in remove mode relabels, hides create, and still appends the pick", () => {
    const props = tagProps({ removing: true });
    render(<TagStepFields {...props} />);
    expect(screen.getByText("Tags to remove")).toBeTruthy();
    expect(
      screen.getByText(
        "These tags come off the contact when they reach this step."
      )
    ).toBeTruthy();
    expect(screen.queryByLabelText("Or create a new tag")).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Choose a tag to remove" })
    );
    fireEvent.click(screen.getByRole("option", { name: "DAO" }));
    expect(props.onChange).toHaveBeenCalledWith(["dao"]);
  });

  it("creates a tag with the trimmed name and clears the box", () => {
    const props = tagProps();
    render(<TagStepFields {...props} />);
    const box = screen.getByLabelText(
      "Or create a new tag"
    ) as HTMLInputElement;
    const create = screen.getByRole("button", {
      name: "Create",
    }) as HTMLButtonElement;
    expect(create.disabled).toBe(true);
    fireEvent.change(box, { target: { value: "  airdrop  " } });
    expect(create.disabled).toBe(false);
    fireEvent.click(create);
    expect(props.onCreate).toHaveBeenCalledWith("airdrop");
    expect(box.value).toBe("");
  });

  it("creates on Enter and ignores other keys", () => {
    const props = tagProps();
    render(<TagStepFields {...props} />);
    const box = screen.getByLabelText("Or create a new tag");
    fireEvent.change(box, { target: { value: "x" } });
    fireEvent.keyDown(box, { key: "a" });
    expect(props.onCreate).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: "Enter" });
    expect(props.onCreate).toHaveBeenCalledWith("x");
  });

  it("does not create a blank name", () => {
    const props = tagProps();
    render(<TagStepFields {...props} />);
    const box = screen.getByLabelText("Or create a new tag");
    fireEvent.change(box, { target: { value: "   " } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(props.onCreate).not.toHaveBeenCalled();
  });

  it("disables create while one is pending and shows Creating", () => {
    const props = tagProps({ creating: true });
    render(<TagStepFields {...props} />);
    const box = screen.getByLabelText("Or create a new tag");
    fireEvent.change(box, { target: { value: "x" } });
    const button = screen.getByRole("button", {
      name: "Creating…",
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.keyDown(box, { key: "Enter" });
    expect(props.onCreate).not.toHaveBeenCalled();
  });
});

describe("ListStepFields", () => {
  it("shows the chosen list's label and the add hint", () => {
    render(<ListStepFields {...listProps({ value: "vip" })} />);
    expect(screen.getByRole("button", { name: "VIP" })).toBeTruthy();
    expect(screen.getByText(/An automation that starts with/)).toBeTruthy();
    expect(screen.getByLabelText("Or create a new list")).toBeTruthy();
  });

  it("falls back to the placeholder for an unknown value", () => {
    render(<ListStepFields {...listProps({ value: "gone" })} />);
    expect(screen.getByRole("button", { name: "Choose a list" })).toBeTruthy();
  });

  it("shows loading in the picker", () => {
    render(<ListStepFields {...listProps({ loading: true })} />);
    expect(screen.getByRole("button", { name: "Loading lists…" })).toBeTruthy();
  });

  it("emits the picked list value", () => {
    const props = listProps();
    render(<ListStepFields {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose a list" }));
    fireEvent.click(screen.getByRole("option", { name: "DAO" }));
    expect(props.onChange).toHaveBeenCalledWith("dao");
  });

  it("in remove mode explains the exit and hides create", () => {
    render(<ListStepFields {...listProps({ removing: true })} />);
    expect(
      screen.getByText(
        "The contact leaves this list when they reach this step."
      )
    ).toBeTruthy();
    expect(screen.queryByLabelText("Or create a new list")).toBeNull();
  });

  it("creates a list with the trimmed name", () => {
    const props = listProps();
    render(<ListStepFields {...props} />);
    const box = screen.getByLabelText("Or create a new list");
    fireEvent.change(box, { target: { value: " Whales " } });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(props.onCreate).toHaveBeenCalledWith("Whales");
  });
});
