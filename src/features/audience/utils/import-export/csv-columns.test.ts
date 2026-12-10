import { describe, expect, it } from "vitest";

import {
  autoMapHeader,
  buildColumnMapping,
  clearPresetMappedColumns,
  dedupeSingleTargets,
  headerTokens,
  looksLikeWallet,
  parseCsvColumns,
} from "./csv-columns";

const EVM = "0x52908400098527886E0F7030069857D2E4169EE7";
const SOL = "7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV";

describe("autoMapHeader", () => {
  it.each([
    ["Email Address", "email"],
    ["email", "email"],
    ["E-mail", "email"],
    ["emailAddress", "email"],
    ["Work Email", "email"],
    ["Full Name", "name"],
    ["First Name", "name"],
    ["last_name", "name"],
    ["Wallet", "wallet"],
    ["Wallet Address", "wallet"],
    ["walletAddress", "wallet"],
    ["Tags", "tags"],
    ["TAGS", "tags"],
    ["Subscriber Status", "status"],
    ["Chain", "chain"],
    ["x", "x"],
    ["X Handle", "x"],
    ["Twitter", "x"],
    ["twitter_username", "x"],
    ["Telegram Username", "telegram"],
    ["Discord ID", "discord"],
    ["Warpcast", "farcaster"],
    ["Farcaster Handle", "farcaster"],
    ["Favorite color", ""],
  ])("maps %s to %s", (header, expected) => {
    expect(autoMapHeader(header)).toBe(expected);
  });

  it.each([
    // Substack: flags about the email, not the email itself.
    "email_disabled",
    "email_status",
    "active_subscription",
    "expiry",
    "prefer_digests",
    "created_at",
    // Names of something else.
    "Company Name",
    "Username",
    // Mailchimp extras.
    "Phone Number",
    "Position X",
  ])("leaves %s unmapped", (header) => {
    expect(autoMapHeader(header)).toBe("");
  });

  it("maps a bare Address column to wallet only when its values are wallets", () => {
    expect(autoMapHeader("Address", [EVM])).toBe("wallet");
    expect(autoMapHeader("address", ["vitalik.eth"])).toBe("wallet");
    expect(autoMapHeader("Public Address", [SOL])).toBe("wallet");
    expect(autoMapHeader("ETH Address", [EVM, "nick.eth"])).toBe("wallet");
    expect(autoMapHeader("Address")).toBe("");
    expect(autoMapHeader("Address", ["123 Main St  Springfield IL"])).toBe("");
    expect(autoMapHeader("Address", [EVM, "42 Elm Road"])).toBe("");
  });

  it.each([
    "IP Address",
    "ipAddress",
    "Street Address",
    "Mailing Address",
    "Physical Address",
    "Billing Address",
    "Shipping Address",
    "Home Address",
    "Postal Address",
  ])("never maps %s to wallet, even with wallet-like values", (header) => {
    expect(autoMapHeader(header, [EVM])).toBe("");
  });
});

describe("headerTokens", () => {
  it("splits punctuation, camelCase and acronyms", () => {
    expect(headerTokens("IPAddress")).toEqual(["ip", "address"]);
    expect(headerTokens("first_name")).toEqual(["first", "name"]);
    expect(headerTokens("E-mail Address")).toEqual(["email", "address"]);
    expect(headerTokens("  ")).toEqual([]);
  });
});

describe("looksLikeWallet", () => {
  it.each([EVM, EVM.toLowerCase(), "vitalik.eth", "sub.name.eth", SOL])(
    "accepts %s",
    (value) => expect(looksLikeWallet(value)).toBe(true)
  );
  it.each(["0x1234", "192.168.0.1", "123 Main St", "a@b.io", ""])(
    "rejects %s",
    (value) => expect(looksLikeWallet(value)).toBe(false)
  );
});

describe("dedupeSingleTargets", () => {
  it("keeps the first email and wallet column and clears the rest", () => {
    const cols = dedupeSingleTargets([
      { header: "email", sample: [], mappedTo: "email" },
      { header: "First", sample: [], mappedTo: "name" },
      { header: "Last", sample: [], mappedTo: "name" },
      { header: "Work Email", sample: [], mappedTo: "email" },
      { header: "Wallet", sample: [], mappedTo: "wallet" },
      { header: "Address", sample: [], mappedTo: "wallet" },
    ]);
    expect(cols.map((c) => c.mappedTo)).toEqual([
      "email",
      "name",
      "name",
      "",
      "wallet",
      "",
    ]);
  });
});

describe("parseCsvColumns", () => {
  it("collects headers, samples and auto-mapping", () => {
    const cols = parseCsvColumns(
      '"email",wallet\na@x.io,0x1\nb@x.io,\nc@x.io,0x3'
    );
    expect(cols).toEqual([
      {
        header: "email",
        sample: ["a@x.io", "b@x.io", "c@x.io"],
        mappedTo: "email",
      },
      { header: "wallet", sample: ["0x1", "0x3"], mappedTo: "wallet" },
    ]);
  });

  it("maps a Substack subscriber export to one email column", () => {
    const cols = parseCsvColumns(
      "email,active_subscription,expiry,email_disabled,prefer_digests,created_at\n" +
        "reader@example.com,false,,false,false,2024-03-01T10:00:00.000Z\n"
    );
    expect(cols.map((c) => [c.header, c.mappedTo])).toEqual([
      ["email", "email"],
      ["active_subscription", ""],
      ["expiry", ""],
      ["email_disabled", ""],
      ["prefer_digests", ""],
      ["created_at", ""],
    ]);
  });

  it("does not map a Mailchimp street Address to wallet", () => {
    const cols = parseCsvColumns(
      "Email Address,First Name,Last Name,Address,Phone Number,TAGS\n" +
        'a@x.io,Ada,Lovelace,"1 Main St  London",555-0100,"vip"\n'
    );
    expect(cols.map((c) => [c.header, c.mappedTo])).toEqual([
      ["Email Address", "email"],
      ["First Name", "name"],
      ["Last Name", "name"],
      ["Address", ""],
      ["Phone Number", ""],
      ["TAGS", "tags"],
    ]);
  });

  it("maps an Address column of wallets, and only one wallet column", () => {
    const cols = parseCsvColumns(
      `email,address,wallet\na@x.io,${EVM},${EVM}\nb@x.io,vitalik.eth,`
    );
    expect(cols.map((c) => c.mappedTo)).toEqual(["email", "wallet", ""]);
  });
});

describe("clearPresetMappedColumns", () => {
  const cols = [
    { header: "Email Address", sample: [], mappedTo: "email" },
    { header: "First Name", sample: [], mappedTo: "name" },
    { header: "Favourite", sample: [], mappedTo: "custom" },
    { header: "Address", sample: [], mappedTo: "" },
  ];

  it("clears columns the preset covers, case- and space-insensitively", () => {
    const next = clearPresetMappedColumns(
      cols,
      new Set(["email address", "first name", "address"])
    );
    expect(next.map((c) => c.mappedTo)).toEqual(["", "", "custom", ""]);
  });

  it("returns the same array when nothing changes", () => {
    expect(clearPresetMappedColumns(cols, new Set())).toBe(cols);
    expect(clearPresetMappedColumns(cols, new Set(["address"]))).toBe(cols);
  });
});

describe("buildColumnMapping", () => {
  it("skips unmapped columns and namespaces custom ones", () => {
    expect(
      buildColumnMapping([
        { header: "Email", sample: [], mappedTo: "email" },
        { header: "Skip me", sample: [], mappedTo: "" },
        { header: "Favorite Color", sample: [], mappedTo: "custom" },
      ])
    ).toEqual({
      Email: "email",
      "Favorite Color": "attributes.Favorite_Color",
    });
  });
});
