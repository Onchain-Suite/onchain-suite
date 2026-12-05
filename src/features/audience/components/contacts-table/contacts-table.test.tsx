import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ContactsTable } from "./contacts-table";
import type { ContactFieldDefinition } from "@/features/audience/contracts/contact-fields";
import type { ContactRow } from "@/features/audience/utils/contact-row";
import { CONTACTS_GRID_STORAGE_KEY } from "@/features/audience/utils/contacts-grid-layout";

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
    portfolioUsd: 1200,
    health: 72,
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
    portfolioUsd: undefined,
    health: undefined,
    lastActive: undefined,
  }),
];

const setup = (over: Partial<Parameters<typeof ContactsTable>[0]> = {}) => {
  const props = {
    rows: ROWS,
    overview: {
      total: 1200,
      withWallet: 900,
      emailReachable: 600,
      pushReachable: 900,
      avgHealth: 55.4,
      activeCount: 300,
      coolingCount: 200,
      coldCount: 100,
    },
    selectedIds: ["2"],
    onSelectionChange: vi.fn(),
    selectionActions: <button type="button">Compose</button>,
    sortDir: null as "asc" | "desc" | null,
    copiedId: null,
    onCycleSort: vi.fn(),
    onOpen: vi.fn(),
    onCopy: vi.fn(),
    fieldColumns: [] as ContactFieldDefinition[],
    paging: {
      page: 1,
      pageSize: 10,
      totalItems: 1200,
      totalPages: 120,
      onPageChange: vi.fn(),
      onPageSizeChange: vi.fn(),
    },
    ...over,
  };
  const view = render(<ContactsTable {...props} />);
  const bodyRows = () =>
    view.container.querySelectorAll<HTMLTableRowElement>("tbody tr");
  const headers = () =>
    [...view.container.querySelectorAll("thead th")].map((th) =>
      th.textContent?.trim()
    );
  return { props, bodyRows, headers, ...view };
};

afterEach(() => window.localStorage.clear());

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
    fireEvent.click(screen.getByRole("button", { name: "vitalik.eth" }));
    expect(props.onOpen).toHaveBeenCalledWith("1");
  });

  it("ticks a box without opening the contact", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText("Select vitalik.eth"));
    const [[ids]] = vi.mocked(props.onSelectionChange).mock.calls;
    expect([...ids].sort()).toEqual(["1", "2"]);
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

  it("swaps the toolbar for the page's bulk actions while rows are selected", () => {
    const { props } = setup();
    const bar = screen.getByRole("region", { name: "Selected contacts" });
    expect(bar).toHaveTextContent("1 selected");
    expect(within(bar).getByRole("button", { name: "Compose" })).toBeVisible();
    expect(screen.queryByRole("button", { name: /Columns/ })).toBeNull();
    fireEvent.click(within(bar).getByRole("button", { name: "Clear" }));
    expect(props.onSelectionChange).toHaveBeenCalledWith([]);
  });

  it("shows the toolbar when nothing is selected", () => {
    setup({ selectedIds: [] });
    expect(
      screen.queryByRole("region", { name: "Selected contacts" })
    ).toBeNull();
    expect(screen.getByRole("button", { name: /Columns/ })).toBeVisible();
    expect(screen.getByRole("button", { name: "Settings" })).toBeVisible();
  });

  it("leaves sorting to the page, and says which way it is sorted", () => {
    const { props, rerender } = setup();
    const sort = screen.getByRole("button", {
      name: "Sort by portfolio value",
    });
    fireEvent.click(sort);
    expect(props.onCycleSort).toHaveBeenCalledTimes(1);
    rerender(<ContactsTable {...props} sortDir="desc" />);
    expect(
      screen.getByRole("button", {
        name: "Sorted by portfolio value, highest first. Sort lowest first",
      })
    ).toBeInTheDocument();
  });

  it("draws the health score as a bar, and a dash when there is none", () => {
    const { bodyRows } = setup();
    expect(
      within(bodyRows()[0]).getByRole("img", { name: "Health 72 out of 100" })
    ).toBeInTheDocument();
    expect(
      within(bodyRows()[1]).queryByRole("img", { name: /Health/ })
    ).toBeNull();
  });

  it("shows a dash for a contact with no value or last-seen yet", () => {
    const { bodyRows, headers } = setup();
    const cells = bodyRows()[1].querySelectorAll("td");
    const at = (title: string) => headers().indexOf(title);
    expect(cells[at("Portfolio")]).toHaveTextContent("-");
    expect(cells[at("Last seen")]).toHaveTextContent("-");
  });

  it("marks a partial portfolio value and says what it is as of", () => {
    const { bodyRows, headers } = setup({
      rows: [
        row({
          onchainAsOf: "2026-11-03T10:00:00.000Z",
          onchainPartial: true,
        }),
      ],
    });
    const cell =
      bodyRows()[0].querySelectorAll("td")[headers().indexOf("Portfolio")];
    expect(cell).toHaveTextContent("$1,200*");
    expect(cell.querySelector("[title]")?.getAttribute("title")).toContain(
      "as of 3 Nov 2026"
    );
    expect(cell.querySelector("[title]")?.getAttribute("title")).toContain(
      "partial"
    );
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

  it("sums up the workspace from the overview, with a dash for what is missing", () => {
    setup({ overview: { total: 1200, withWallet: 900, avgHealth: 55.4 } });
    const tile = (label: string) =>
      screen.getByText(label, { selector: "dt" }).parentElement as HTMLElement;
    expect(tile("Contacts")).toHaveTextContent("1,200");
    expect(tile("Contacts")).toHaveTextContent("900 with a wallet");
    expect(tile("Average health")).toHaveTextContent("55");
    expect(tile("Email reachable")).toHaveTextContent("-");
    expect(tile("Email reachable")).toHaveTextContent("Not reported yet");
  });

  it("restores the column order saved in this browser", async () => {
    window.localStorage.setItem(
      CONTACTS_GRID_STORAGE_KEY,
      JSON.stringify({
        order: ["value", "contact", "stage"],
        hidden: ["tags"],
        settings: {},
      })
    );
    const { headers, findByText } = setup({ selectedIds: [] });
    await findByText("Portfolio");
    const order = headers().filter(Boolean);
    expect(order.indexOf("Portfolio")).toBeLessThan(order.indexOf("Contact"));
    expect(order).not.toContain("Tags");
  });

  it("pages through the server, and resets to a size the viewer picks", () => {
    const { props } = setup({ selectedIds: [] });
    expect(screen.getByText("1 - 10 of 1,200 contacts")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /next page/i }));
    expect(props.paging.onPageChange).toHaveBeenCalledWith(2);
  });
});
