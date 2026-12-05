import { describe, expect, it } from "vitest";

import { contactRows, filterRows, listRows } from "./audience-step-rows";

describe("contactRows", () => {
  const contacts = [
    { id: "1", name: "A", email: "a@x.com", walletAddress: "" },
    {
      id: "2",
      name: "B",
      email: "",
      walletAddress: "0xabc",
      walletShort: "0xa",
    },
  ];

  it("disables contacts the email channel cannot reach", () => {
    const rows = contactRows(contacts, false);
    expect(rows[0].disabled).toBeUndefined();
    expect(rows[0].trailing).toBe("a@x.com");
    expect(rows[1]).toMatchObject({ disabled: true, disabledHint: "No email" });
  });

  it("disables contacts without a wallet on wallet channels", () => {
    const rows = contactRows(contacts, true);
    expect(rows[0]).toMatchObject({
      disabled: true,
      disabledHint: "No wallet",
    });
    expect(rows[1].trailing).toBe("0xa");
  });
});

describe("listRows", () => {
  it("maps name and count", () => {
    expect(
      listRows([{ id: "l", name: "L", count: 3, starred: false }], false)
    ).toEqual([{ id: "l", title: "L", count: 3 }]);
  });
});

describe("filterRows", () => {
  const rows = [
    { id: "1", title: "Alpha" },
    { id: "2", title: "Beta", trailing: "ALPHA@x.com" },
  ];

  it("matches title and trailing, case-insensitively", () => {
    expect(filterRows(rows, " alpha ").map((r) => r.id)).toEqual(["1", "2"]);
    expect(filterRows(rows, "")).toBe(rows);
  });
});
