import { describe, expect, it } from "vitest";

import type { AudienceProfile } from "../audience.service";
import {
  buildEmailRecipients,
  normalizeProfilesPage,
  selectedWalletAddresses,
} from "./audience-page-contacts";
import type { ContactRow } from "./contact-row";

const row = (id: string, email?: string, walletFull?: string) =>
  ({ id, displayName: `n${id}`, email, walletFull }) as unknown as ContactRow;

const profile = (id: string) => ({ id }) as AudienceProfile;

describe("normalizeProfilesPage", () => {
  it("accepts a bare array", () => {
    expect(normalizeProfilesPage([profile("1")])).toEqual({
      items: [profile("1")],
      meta: null,
    });
  });

  it("prefers items over data and keeps object meta", () => {
    expect(
      normalizeProfilesPage({
        items: [profile("1")],
        data: [profile("2")],
        meta: { totalItems: 4 },
      })
    ).toEqual({ items: [profile("1")], meta: { totalItems: 4 } });
    expect(normalizeProfilesPage({ data: [profile("2")] }).items).toEqual([
      profile("2"),
    ]);
  });

  it("ignores a non-object meta and an empty envelope", () => {
    expect(normalizeProfilesPage({ meta: "x" })).toEqual({
      items: [],
      meta: null,
    });
  });
});

describe("selection helpers", () => {
  const rows = [
    row("1", "a@x.co", "0xA"),
    row("2", undefined, "0xA"),
    row("3", "c@x.co"),
  ];

  it("builds recipients only for selected rows with an email", () => {
    expect(buildEmailRecipients(rows, ["1", "2", "3"])).toEqual([
      { id: "1", name: "n1", email: "a@x.co" },
      { id: "3", name: "n3", email: "c@x.co" },
    ]);
    expect(buildEmailRecipients(rows, [])).toEqual([]);
  });

  it("dedupes selected wallet addresses", () => {
    expect(selectedWalletAddresses(rows, ["1", "2", "3"])).toEqual(["0xA"]);
  });
});
