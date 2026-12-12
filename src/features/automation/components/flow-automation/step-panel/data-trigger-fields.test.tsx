import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  DataTriggerFields,
  type DataTriggerFieldsProps,
  hasDataTriggerPanel,
} from "./data-trigger-fields";
import type { BuilderIssue } from "@/automation/utils/builder-issues";

const listFields = vi.fn();
vi.mock("@/audience/contact-fields.service", () => ({
  contactFieldsService: { list: (...a: unknown[]) => listFields(...a) },
}));

const getEventsCatalog = vi.fn();
vi.mock("@/automation/automation.service", () => ({
  automationService: {
    getEventsCatalog: (...a: unknown[]) => getEventsCatalog(...a),
  },
}));

const def = (key: string, over: Record<string, unknown> = {}) => ({
  id: key,
  key,
  label: key,
  type: "number",
  options: [],
  defaultValue: null,
  description: null,
  showInTable: false,
  position: 0,
  createdAt: "",
  updatedAt: "",
  ...over,
});

const issue = (code: string, path: string): BuilderIssue => ({
  id: code,
  severity: "error",
  code,
  message: `${code} message`,
  nodeId: "n",
  path,
  source: "server",
});

const setup = (over: Partial<DataTriggerFieldsProps> = {}) => {
  const onChange = vi.fn();
  const utils = render(
    <QueryClientProvider client={new QueryClient()}>
      <DataTriggerFields
        type="field_changed"
        data={{}}
        issues={[]}
        onChange={onChange}
        {...over}
      />
    </QueryClientProvider>
  );
  return { onChange, ...utils };
};

beforeEach(() => {
  listFields.mockReset();
  getEventsCatalog.mockReset();
  getEventsCatalog.mockResolvedValue([]);
});

describe("hasDataTriggerPanel", () => {
  it("is true only for the two data triggers", () => {
    expect(hasDataTriggerPanel("field_changed")).toBe(true);
    expect(hasDataTriggerPanel("custom_event")).toBe(true);
    expect(hasDataTriggerPanel("webhook")).toBe(false);
    expect(hasDataTriggerPanel("")).toBe(false);
  });
});

describe("DataTriggerFields", () => {
  it("renders nothing for any other trigger type", () => {
    const { container } = setup({ type: "wallet_connected" });
    expect(container.textContent).toBe("");
    expect(listFields).not.toHaveBeenCalled();
  });
});

describe("DataTriggerFields field_changed", () => {
  it("says it is loading until the fields arrive", async () => {
    listFields.mockResolvedValue([def("points")]);
    setup();
    expect(screen.getByText("Loading contact fields…")).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Pick a field" })
    ).toBeTruthy();
    expect(listFields).toHaveBeenCalledTimes(1);
  });

  it("lists the defined fields with their key and type", async () => {
    listFields.mockResolvedValue([
      def("points", { label: "Points" }),
      def("tier", { label: "tier", type: "text" }),
    ]);
    setup();
    fireEvent.click(
      await screen.findByRole("button", { name: "Pick a field" })
    );
    expect(
      screen.getByRole("option", { name: /Points\s*points · number/ })
    ).toBeTruthy();
    expect(screen.getByRole("option", { name: /tier\s*text/ })).toBeTruthy();
  });

  it("drops blank keys and falls back to the key for a blank label", async () => {
    listFields.mockResolvedValue([
      def("  ", { label: "Ghost" }),
      def(" pts ", { label: "  " }),
    ]);
    setup();
    fireEvent.click(
      await screen.findByRole("button", { name: "Pick a field" })
    );
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0].textContent).toContain("pts");
    expect(options[0].textContent).not.toContain("Ghost");
  });

  it("picking a field starts on the plain changes operator with no value", async () => {
    listFields.mockResolvedValue([def("points", { label: "Points" })]);
    const { onChange } = setup();
    fireEvent.click(
      await screen.findByRole("button", { name: "Pick a field" })
    );
    fireEvent.click(screen.getByRole("option", { name: /Points/ }));
    expect(onChange).toHaveBeenCalledWith({
      key: "points",
      op: "changed",
      value: undefined,
    });
  });

  it("emits the threshold as a number and an emptied box as no value", async () => {
    listFields.mockResolvedValue([def("points", { label: "Points" })]);
    const { onChange } = setup({
      data: { key: "points", op: "crossed_above", value: 5 },
    });
    const box = (await screen.findByLabelText("Value")) as HTMLInputElement;
    expect(box.value).toBe("5");
    fireEvent.change(box, { target: { value: "1000" } });
    expect(onChange).toHaveBeenLastCalledWith({ value: 1000 });
    fireEvent.change(box, { target: { value: "" } });
    expect(onChange).toHaveBeenLastCalledWith({ value: undefined });
    expect(screen.getByText("Threshold")).toBeTruthy();
  });

  it("keeps a real zero threshold on screen", async () => {
    listFields.mockResolvedValue([def("points")]);
    setup({ data: { key: "points", op: "crossed_above", value: 0 } });
    expect(
      ((await screen.findByLabelText("Value")) as HTMLInputElement).value
    ).toBe("0");
  });

  it("shows the empty state when the workspace has no fields", async () => {
    listFields.mockResolvedValue([]);
    setup();
    expect(await screen.findByText("No contact fields yet")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Settings, Contact fields/ })
    ).toHaveAttribute("href", "/settings?tab=fields");
  });

  it("falls back to a free text key when the backend has no fields route", async () => {
    listFields.mockResolvedValue(null);
    const { onChange } = setup();
    const input = await screen.findByLabelText("Field key");
    fireEvent.change(input, { target: { value: " points " } });
    expect(onChange).toHaveBeenCalledWith({ key: "points" });
  });

  it("treats a failed read like an unknown field list", async () => {
    listFields.mockRejectedValue(new Error("boom"));
    setup();
    expect(await screen.findByLabelText("Field key")).toBeTruthy();
    expect(screen.queryByText("Loading contact fields…")).toBeNull();
  });

  it("warns about a stored key that is not a defined field", async () => {
    listFields.mockResolvedValue([def("points")]);
    setup({ data: { key: "legacy", op: "changed" } });
    expect(
      await screen.findByText(/"legacy" is not a defined contact field/)
    ).toBeTruthy();
  });

  it("shows the server's issue on the field", async () => {
    listFields.mockResolvedValue([def("points", { label: "Points" })]);
    setup({
      data: { key: "points", op: "crossed_above" },
      issues: [issue("FIELD_TRIGGER_VALUE_INVALID", "data.value")],
    });
    expect(
      await screen.findByText("FIELD_TRIGGER_VALUE_INVALID message")
    ).toBeTruthy();
  });
});

describe("DataTriggerFields custom_event", () => {
  const custom = (over: Partial<DataTriggerFieldsProps> = {}) =>
    setup({ type: "custom_event", ...over });

  it("does not read contact fields", async () => {
    custom();
    await screen.findByLabelText("Event");
    expect(listFields).not.toHaveBeenCalled();
  });

  it("tells you to type a name when the catalog is empty", async () => {
    custom();
    expect(
      await screen.findByText(/Type the name your app sends/)
    ).toBeTruthy();
  });

  it("suggests the event names the org has sent", async () => {
    getEventsCatalog.mockResolvedValue(["signup", "purchase"]);
    const { container } = custom();
    await screen.findByText(/Pick one your app has sent/);
    expect(
      Array.from(container.querySelectorAll("datalist option")).map(
        (o) => (o as HTMLOptionElement).value
      )
    ).toEqual(["signup", "purchase"]);
  });

  it("treats a failed catalog read as no suggestions", async () => {
    getEventsCatalog.mockRejectedValue(new Error("down"));
    const { container } = custom();
    await waitFor(() => expect(getEventsCatalog).toHaveBeenCalled());
    expect(container.querySelector("datalist")).toBeNull();
    expect(screen.getByText(/Type the name your app sends/)).toBeTruthy();
  });

  it("mirrors a typed name into the event list", async () => {
    const { onChange } = custom({ data: { event: "" } });
    fireEvent.change(await screen.findByLabelText("Event"), {
      target: { value: "signup" },
    });
    expect(onChange).toHaveBeenCalledWith({
      event: "signup",
      eventNames: ["signup"],
    });
  });

  it("empties the event list when the name is cleared", async () => {
    const { onChange } = custom({
      data: { event: "signup", eventNames: ["signup"] },
    });
    fireEvent.change(await screen.findByLabelText("Event"), {
      target: { value: "" },
    });
    expect(onChange).toHaveBeenCalledWith({ event: "", eventNames: [] });
  });

  it("leaves a hand made list of several names alone", async () => {
    const { onChange } = custom({
      data: { event: "a", eventNames: ["a", "b"] },
    });
    fireEvent.change(await screen.findByLabelText("Event"), {
      target: { value: "c" },
    });
    expect(onChange).toHaveBeenCalledWith({ event: "c" });
  });

  it("trims the name on blur", async () => {
    const { onChange } = custom({ data: { event: " signup " } });
    const input = await screen.findByLabelText("Event");
    fireEvent.blur(input, { target: { value: " signup " } });
    expect(onChange).toHaveBeenCalledWith({
      event: "signup",
      eventNames: ["signup"],
    });
  });

  it("adds a property filter as a trigger filter", async () => {
    const { onChange } = custom({ data: { event: "signup" } });
    fireEvent.click(
      await screen.findByRole("button", { name: "Add a property filter" })
    );
    // A blank row is not a filter yet.
    expect(onChange).toHaveBeenCalledWith({ filters: [] });
    fireEvent.change(screen.getByLabelText("Payload path"), {
      target: { value: "tier" },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      filters: [{ path: "tier", operator: "eq" }],
    });
  });

  it("reads stored filters of either spelling", async () => {
    custom({
      data: {
        filters: [
          { path: "tier", operator: "neq", value: "gold" },
          { path: "n", op: "gte", value: 3 },
        ],
      },
    });
    const values = (await screen.findAllByLabelText(
      "Filter value"
    )) as HTMLInputElement[];
    expect(values.map((v) => v.value)).toEqual(["gold", "3"]);
  });

  it("shows server issues under the event and the filters", async () => {
    custom({
      data: { event: "signup" },
      issues: [
        issue("EVENT_NAME_INVALID", "data.event"),
        issue("FILTER_BAD", "data.filters"),
      ],
    });
    expect(await screen.findByText("EVENT_NAME_INVALID message")).toBeTruthy();
    expect(screen.getByText("FILTER_BAD message")).toBeTruthy();
  });
});
