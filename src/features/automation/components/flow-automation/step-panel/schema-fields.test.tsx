import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SchemaFields, type SchemaFieldsProps } from "./schema-fields";
import type { BuilderSchemaField } from "@/automation/utils/builder-schema";

const field = (over: Partial<BuilderSchemaField>): BuilderSchemaField => ({
  key: "k",
  label: "Thing",
  type: "text",
  required: false,
  advanced: false,
  options: [],
  ...over,
});

const setup = (over: Partial<SchemaFieldsProps> = {}) => {
  const onValue = vi.fn();
  const utils = render(
    <SchemaFields
      fields={[]}
      values={{}}
      loading={false}
      error={null}
      eventSuggestions={[]}
      onValue={onValue}
      {...over}
    />
  );
  return { onValue, ...utils };
};

describe("SchemaFields states", () => {
  it("renders nothing when there are no fields and nothing is loading", () => {
    const { container } = setup();
    expect(container.textContent).toBe("");
  });

  it("says its settings are loading while no field has arrived", () => {
    setup({ loading: true });
    expect(screen.getByText("Loading its settings…")).toBeTruthy();
  });

  it("drops the loading line once fields are there", () => {
    setup({ loading: true, fields: [field({ label: "Name" })] });
    expect(screen.queryByText("Loading its settings…")).toBeNull();
    expect(screen.getByText("Name")).toBeTruthy();
  });

  it("shows the load error", () => {
    setup({ error: "boom" });
    expect(screen.getByText("Couldn't load its settings: boom")).toBeTruthy();
  });

  it("marks a required field and shows its description", () => {
    setup({
      fields: [
        field({ label: "Name", required: true, description: "Help me" }),
      ],
    });
    expect(screen.getByText("Name *")).toBeTruthy();
    expect(screen.getByText("Help me")).toBeTruthy();
  });
});

describe("SchemaFields text and number", () => {
  it("emits the typed text with the field", () => {
    const f = field({ key: "name", placeholder: "Your name" });
    const { onValue } = setup({ fields: [f], values: { name: "a" } });
    const input = screen.getByPlaceholderText("Your name") as HTMLInputElement;
    expect(input.value).toBe("a");
    fireEvent.change(input, { target: { value: "ab" } });
    expect(onValue).toHaveBeenCalledWith(f, "ab");
  });

  it("shows an unknown value as empty and a real zero as 0", () => {
    const f = field({ key: "n", type: "number", placeholder: "n" });
    const { rerender } = setup({ fields: [f], values: {} });
    expect((screen.getByPlaceholderText("n") as HTMLInputElement).value).toBe(
      ""
    );
    rerender(
      <SchemaFields
        fields={[f]}
        values={{ n: null }}
        loading={false}
        error={null}
        eventSuggestions={[]}
        onValue={vi.fn()}
      />
    );
    expect((screen.getByPlaceholderText("n") as HTMLInputElement).value).toBe(
      ""
    );
    rerender(
      <SchemaFields
        fields={[f]}
        values={{ n: 0 }}
        loading={false}
        error={null}
        eventSuggestions={[]}
        onValue={vi.fn()}
      />
    );
    expect((screen.getByPlaceholderText("n") as HTMLInputElement).value).toBe(
      "0"
    );
  });

  it("emits numbers for number and integer fields and empty text when cleared", () => {
    const f = field({ key: "n", type: "integer", placeholder: "n" });
    const { onValue } = setup({ fields: [f], values: { n: 4 } });
    const input = screen.getByPlaceholderText("n") as HTMLInputElement;
    expect(input.type).toBe("number");
    fireEvent.change(input, { target: { value: "12" } });
    expect(onValue).toHaveBeenLastCalledWith(f, 12);
    fireEvent.change(input, { target: { value: "" } });
    expect(onValue).toHaveBeenLastCalledWith(f, "");
  });

  it("uses a date input for date fields", () => {
    setup({ fields: [field({ type: "date", placeholder: "d" })] });
    expect((screen.getByPlaceholderText("d") as HTMLInputElement).type).toBe(
      "date"
    );
  });

  it("uses a textarea for multiline types and emits its text", () => {
    for (const type of ["textarea", "multiline", "long_text"]) {
      const f = field({ key: "m", type, placeholder: `m-${type}` });
      const { onValue, unmount } = setup({ fields: [f], values: { m: "x" } });
      const box = screen.getByPlaceholderText(
        `m-${type}`
      ) as HTMLTextAreaElement;
      expect(box.tagName).toBe("TEXTAREA");
      expect(box.value).toBe("x");
      fireEvent.change(box, { target: { value: "xy" } });
      expect(onValue).toHaveBeenCalledWith(f, "xy");
      unmount();
    }
  });

  it("offers recent event names only on the event field", () => {
    const { container } = setup({
      fields: [field({ key: "event" }), field({ key: "other" })],
      eventSuggestions: ["signup", "purchase"],
    });
    const lists = container.querySelectorAll("datalist");
    expect(lists).toHaveLength(1);
    expect(
      Array.from(lists[0].querySelectorAll("option")).map((o) => o.value)
    ).toEqual(["signup", "purchase"]);
    const inputs = container.querySelectorAll("input");
    expect(inputs[0].getAttribute("list")).toBe(lists[0].id);
    expect(inputs[1].getAttribute("list")).toBeNull();
  });

  it("renders no suggestion list when there are none", () => {
    const { container } = setup({ fields: [field({ key: "event" })] });
    expect(container.querySelector("datalist")).toBeNull();
  });
});

describe("SchemaFields choices", () => {
  const select = field({
    key: "tier",
    label: "Tier",
    type: "select",
    options: [
      { value: "g", label: "Gold" },
      { value: "s", label: "Silver" },
    ],
  });

  it("shows the chosen option's label and emits the picked value", () => {
    const { onValue } = setup({ fields: [select], values: { tier: "g" } });
    fireEvent.click(screen.getByRole("button", { name: "Gold" }));
    fireEvent.click(screen.getByRole("option", { name: "Silver" }));
    expect(onValue).toHaveBeenCalledWith(select, "s");
  });

  it("falls back to a Choose placeholder, or the field's own", () => {
    const { rerender } = setup({ fields: [select] });
    expect(screen.getByRole("button", { name: "Choose tier" })).toBeTruthy();
    rerender(
      <SchemaFields
        fields={[{ ...select, placeholder: "Pick one" }]}
        values={{}}
        loading={false}
        error={null}
        eventSuggestions={[]}
        onValue={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: "Pick one" })).toBeTruthy();
  });

  it("treats enum and any field with options as a select", () => {
    setup({
      fields: [
        field({ key: "a", label: "A", type: "enum" }),
        field({
          key: "b",
          label: "B",
          type: "text",
          options: [{ value: "1", label: "One" }],
        }),
      ],
    });
    expect(screen.getByRole("button", { name: "Choose a" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Choose b" })).toBeTruthy();
  });

  it("flips a boolean switch, and only a real true reads as on", () => {
    const f = field({
      key: "on",
      label: "Enabled",
      type: "boolean",
      description: "d",
    });
    const { onValue, rerender } = setup({
      fields: [f],
      values: { on: "true" },
    });
    const sw = screen.getByRole("switch", { name: "Enabled" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("d")).toBeTruthy();
    fireEvent.click(sw);
    expect(onValue).toHaveBeenLastCalledWith(f, true);
    rerender(
      <SchemaFields
        fields={[f]}
        values={{ on: true }}
        loading={false}
        error={null}
        eventSuggestions={[]}
        onValue={onValue}
      />
    );
    const on = screen.getByRole("switch", { name: "Enabled" });
    expect(on.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(on);
    expect(onValue).toHaveBeenLastCalledWith(f, false);
  });

  it("treats toggle like boolean", () => {
    setup({ fields: [field({ label: "T", type: "toggle" })] });
    expect(screen.getByRole("switch", { name: "T" })).toBeTruthy();
  });
});

describe("SchemaFields json", () => {
  it("shows the stored value pretty printed", () => {
    const f = field({ key: "j", type: "json", placeholder: "j" });
    setup({ fields: [f], values: { j: { a: 1 } } });
    expect(
      (screen.getByPlaceholderText("j") as HTMLTextAreaElement).value
    ).toBe(JSON.stringify({ a: 1 }, null, 2));
  });

  it("shows an unknown value as an empty box with the default placeholder", () => {
    setup({ fields: [field({ type: "object" })] });
    expect(
      (screen.getByPlaceholderText("Valid JSON") as HTMLTextAreaElement).value
    ).toBe("");
    expect(
      screen.queryByText("Enter valid JSON to apply this field.")
    ).toBeNull();
  });

  it("applies valid JSON as it parses", () => {
    const f = field({ key: "j", type: "json", placeholder: "j" });
    const { onValue } = setup({ fields: [f] });
    fireEvent.change(screen.getByPlaceholderText("j"), {
      target: { value: '{"a": 2}' },
    });
    expect(onValue).toHaveBeenCalledWith(f, { a: 2 });
  });

  it("keeps invalid JSON as a draft, warns, and emits nothing", () => {
    const f = field({ key: "j", type: "array", placeholder: "j" });
    const { onValue } = setup({ fields: [f] });
    const box = screen.getByPlaceholderText("j") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "[1," } });
    expect(onValue).not.toHaveBeenCalled();
    expect(box.value).toBe("[1,");
    expect(
      screen.getByText("Enter valid JSON to apply this field.")
    ).toBeTruthy();
  });

  it("clears an array field to [] and other json fields to {}", () => {
    const arr = field({ key: "a", type: "array", placeholder: "a" });
    const obj = field({ key: "o", type: "object", placeholder: "o" });
    const { onValue } = setup({
      fields: [arr, obj],
      values: { a: [1], o: { x: 1 } },
    });
    fireEvent.change(screen.getByPlaceholderText("a"), {
      target: { value: "" },
    });
    expect(onValue).toHaveBeenLastCalledWith(arr, []);
    fireEvent.change(screen.getByPlaceholderText("o"), {
      target: { value: "  " },
    });
    expect(onValue).toHaveBeenLastCalledWith(obj, {});
  });
});
