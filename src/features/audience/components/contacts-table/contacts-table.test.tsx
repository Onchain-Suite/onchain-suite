import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ContactFieldDefinition } from "../../contracts/contact-fields";
import type { ContactRow } from "../../utils/contact-row";
import { ContactsTable } from "./contacts-table";

const row = (over: Partial<ContactRow>): ContactRow =>
  ({
    id: "1",
    displayName: "vitalik.eth",
    hasNamedIdentity: true,
    walletFull: "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
    walletShort: "0xd8dA…6045",
    verified: false,
    tags: [],
    reach: { email: true, push: false, x: false },
    socials: {},
    stage: "engaged",
    fields: {},
    lifetimeUsd: 1200,
    lastActive: "2h ago",
    ...over,
  }) as ContactRow;

const ROWS = [
  row({}),
  row({
    id: "2",
    displayName: "0x71C7…976F",
    hasNamedIdentity: false,
    walletShort: "0x71C7…976F",
    lifetimeUsd: undefined,
    lastActive: undefined,
  }),
];

const setup = (over: Partial<Parameters<typeof ContactsTable>[0]> = {}) => {
  const props = {
    rows: ROWS,
    selectedIds: ["2"],
    sortDir: null as "asc" | "desc" | null,
    copiedId: null,
    onCycleSort: vi.fn(),
    onOpen: vi.fn(),
    onToggle: vi.fn(),
    onCopy: vi.fn(),
    fieldColumns: [] as ContactFieldDefinition[],
    ...over,
  };
  const view = render(<ContactsTable {...props} />);
  const bodyRows = () =>
    view.container.querySelectorAll<HTMLTableRowElement>("tbody tr");
  return { props, bodyRows, ...view };
};

describe("ContactsTable (ReUI data grid)", () => {
  it("renders every row it is given, in order, without paging them", () => {
    const many = Array.from({ length: 25 }, (_, i) =>
      row({ id: String(i), displayName: `contact-${i}` })
    );
    const { bodyRows } = setup({ rows: many, selectedIds: [] });
    expect(bodyRows()).toHaveLength(25);
    expect(bodyRows()[24]).toHaveTextContent("contact-24");
  });

  it("opens a contact when its row is clicked", () => {
    const { props, bodyRows } = setup();
    fireEvent.click(within(bodyRows()[0]).getByText("Engaged"));
    expect(props.onOpen).toHaveBeenCalledWith("1");
  });

  // The name is a button so the row can be opened from the keyboard.
  it("opens a contact from its name button", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("button", { name: /vitalik\.eth/ }));
    expect(props.onOpen).toHaveBeenCalledWith("1");
  });

  it("ticks a box without opening the contact", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText("Select vitalik.eth"));
    expect(props.onToggle).toHaveBeenCalledWith("1");
    expect(props.onOpen).not.toHaveBeenCalled();
  });

  it("copies a wallet without opening the contact", () => {
    const { props, bodyRows } = setup();
    fireEvent.click(
      within(bodyRows()[0]).getByRole("button", {
        name: "Copy wallet address",
      })
    );
    expect(props.onCopy).toHaveBeenCalledWith(ROWS[0]);
    expect(props.onOpen).not.toHaveBeenCalled();
  });

  it("marks the selected rows", () => {
    const { bodyRows } = setup();
    expect(bodyRows()[0]).not.toHaveAttribute("data-state", "selected");
    expect(bodyRows()[1]).toHaveAttribute("data-state", "selected");
  });

  it("leaves sorting to the page, and says which way it is sorted", () => {
    const { props, rerender } = setup();
    const sort = screen.getByRole("button", { name: "Sort by lifetime value" });
    fireEvent.click(sort);
    expect(props.onCycleSort).toHaveBeenCalledTimes(1);
    rerender(<ContactsTable {...props} sortDir="desc" />);
    expect(
      screen.getByRole("button", {
        name: "Sorted by lifetime value, highest first. Sort lowest first",
      })
    ).toBeInTheDocument();
  });

  it("shows a dash for a contact with no value or last-seen yet", () => {
    const { bodyRows } = setup();
    const cells = bodyRows()[1].querySelectorAll("td");
    expect(cells[2]).toHaveTextContent("-");
    expect(cells[3]).toHaveTextContent("-");
  });

  it("adds a column per contact field shown in the table", () => {
    const field = {
      id: "f1",
      key: "plan_tier",
      label: "Plan tier",
      type: "text",
      description: null,
    } as unknown as ContactFieldDefinition;
    const { bodyRows } = setup({
      fieldColumns: [field],
      rows: [row({ fields: { plan_tier: "gold" } })],
    });
    expect(screen.getByText("Plan tier")).toBeInTheDocument();
    expect(bodyRows()[0]).toHaveTextContent("gold");
  });
});
