import { describe, expect, it } from "vitest";

import {
  describeLedgerEntry,
  formatLedgerUsd,
  isLowBalance,
  isPaygPlanName,
  ledgerEntryView,
  meterLabel,
  parseTopUpAmount,
  paygWalletView,
  recentLedger,
  spendByCategory,
  topUpAmountFromParam,
} from "./payg-wallet";
import type { PaygWallet } from "@/billing/contracts";

const wallet = (over: Partial<PaygWallet> = {}): PaygWallet => ({
  balanceUsd: 5,
  ...over,
});

describe("formatLedgerUsd", () => {
  it("keeps sub-cent precision, up to four places", () => {
    expect(formatLedgerUsd(0.0042)).toBe("$0.0042");
    expect(formatLedgerUsd(-0.00005)).toBe("-$0.0001");
  });

  it("keeps a real zero as $0.00", () => {
    expect(formatLedgerUsd(0)).toBe("$0.00");
  });
});

describe("meterLabel", () => {
  it("names both keys of the on-chain meter the same", () => {
    expect(meterLabel("goldrushCredits")).toBe("Onchain credits");
    expect(meterLabel("onchainCredits")).toBe("Onchain credits");
  });

  it("falls back to the raw key", () => {
    expect(meterLabel("mystery")).toBe("mystery");
  });
});

describe("describeLedgerEntry", () => {
  it("names the non-usage kinds", () => {
    expect(describeLedgerEntry({ kind: "topup" })).toBe("Top up");
    expect(describeLedgerEntry({ kind: "grant" })).toBe("Credit grant");
    expect(describeLedgerEntry({ kind: "adjustment" })).toBe("Adjustment");
  });

  it("names a debit by its meter and quantity", () => {
    expect(describeLedgerEntry({ meter: "aiCredits", quantity: 1200 })).toBe(
      "AI credits · 1,200"
    );
  });

  it("drops a zero, negative or missing quantity", () => {
    expect(describeLedgerEntry({ meter: "messages", quantity: 0 })).toBe(
      "Email"
    );
    expect(describeLedgerEntry({ meter: "messages", quantity: -3 })).toBe(
      "Email"
    );
    expect(describeLedgerEntry({ meter: "messages", quantity: null })).toBe(
      "Email"
    );
  });

  it("is Usage with no meter, and the raw key for an unknown meter", () => {
    expect(describeLedgerEntry({})).toBe("Usage");
    expect(describeLedgerEntry({ meter: null })).toBe("Usage");
    expect(describeLedgerEntry({ meter: "zzz" })).toBe("zzz");
  });
});

describe("isPaygPlanName", () => {
  it("matches the slug, ignoring case and spaces", () => {
    expect(isPaygPlanName(" PAYG ")).toBe(true);
    expect(isPaygPlanName("Growth")).toBe(false);
    expect(isPaygPlanName("")).toBe(false);
  });
});

describe("spendByCategory", () => {
  it("drops zero and negative spend and sorts biggest first", () => {
    const w = wallet({
      spendByMeter: [
        { meter: "a", spentUsd: 1, quantity: 1 },
        { meter: "b", spentUsd: 0, quantity: 1 },
        { meter: "c", spentUsd: 3, quantity: 1 },
        { meter: "d", spentUsd: -2, quantity: 1 },
      ],
    });
    expect(spendByCategory(w).map((s) => s.meter)).toEqual(["c", "a"]);
  });

  it("does not reorder the wallet's own list", () => {
    const list = [
      { meter: "a", spentUsd: 1, quantity: 1 },
      { meter: "c", spentUsd: 3, quantity: 1 },
    ];
    spendByCategory(wallet({ spendByMeter: list }));
    expect(list.map((s) => s.meter)).toEqual(["a", "c"]);
  });

  it("is empty with no spend list", () => {
    expect(spendByCategory(wallet())).toEqual([]);
  });
});

describe("recentLedger", () => {
  it("keeps the first five", () => {
    const ledger = Array.from({ length: 8 }, (_, i) => ({ id: `e${i}` }));
    expect(recentLedger(wallet({ ledger })).map((e) => e.id)).toEqual([
      "e0",
      "e1",
      "e2",
      "e3",
      "e4",
    ]);
  });

  it("is empty with no ledger", () => {
    expect(recentLedger(wallet())).toEqual([]);
  });
});

describe("isLowBalance", () => {
  it("is low under a dollar, including a real zero", () => {
    expect(isLowBalance(0.99)).toBe(true);
    expect(isLowBalance(0)).toBe(true);
  });

  it("is not low at a dollar or more", () => {
    expect(isLowBalance(1)).toBe(false);
  });

  it("is not low when unknown", () => {
    expect(isLowBalance(null)).toBe(false);
  });
});

describe("ledgerEntryView", () => {
  it("converts signed micro-USD to USD", () => {
    expect(
      ledgerEntryView({ id: "x", deltaMicroUsd: -2_500 }, 0).amountUsd
    ).toBe(-0.0025);
    expect(ledgerEntryView({ deltaMicroUsd: 0 }, 0).amountUsd).toBe(0);
  });

  it("leaves an unusable amount unknown (NaN), not 0", () => {
    expect(ledgerEntryView({}, 0).amountUsd).toBeNaN();
    expect(
      ledgerEntryView({ deltaMicroUsd: "5" as unknown as number }, 0).amountUsd
    ).toBeNaN();
  });

  it("keys by id, else by label and position", () => {
    expect(ledgerEntryView({ id: "x" }, 2).key).toBe("x");
    expect(ledgerEntryView({ kind: "topup" }, 2).key).toBe("Top up-2");
  });

  it("has no date when the entry has none", () => {
    expect(ledgerEntryView({}, 0).when).toBe("");
    expect(
      ledgerEntryView({ createdAt: "2026-12-12T12:00:00Z" }, 0).when
    ).not.toBe("");
  });
});

describe("topUpAmountFromParam", () => {
  it("rounds a shortfall up", () => {
    expect(topUpAmountFromParam("42.2")).toBe("43");
  });

  it("clamps to 10 and 1000", () => {
    expect(topUpAmountFromParam("3")).toBe("10");
    expect(topUpAmountFromParam("0")).toBe("10");
    expect(topUpAmountFromParam("-5")).toBe("10");
    expect(topUpAmountFromParam("99999")).toBe("1000");
  });

  it("is null for no or unusable input", () => {
    expect(topUpAmountFromParam(null)).toBeNull();
    expect(topUpAmountFromParam(undefined)).toBeNull();
    expect(topUpAmountFromParam("")).toBeNull();
    expect(topUpAmountFromParam("abc")).toBeNull();
    expect(topUpAmountFromParam("Infinity")).toBeNull();
  });
});

describe("parseTopUpAmount", () => {
  it("accepts the bounds", () => {
    expect(parseTopUpAmount("10")).toBe(10);
    expect(parseTopUpAmount("1000")).toBe(1000);
    expect(parseTopUpAmount("25.5")).toBe(25.5);
  });

  it("rejects out of range, empty and malformed text", () => {
    for (const bad of ["9.99", "1000.01", "0", "-10", "", "abc", "NaN"]) {
      expect(parseTopUpAmount(bad)).toBeNull();
    }
  });
});

describe("paygWalletView", () => {
  it("keeps an unknown balance unknown, and not low", () => {
    const view = paygWalletView(wallet({ balanceUsd: null }));
    expect(view.balanceUsd).toBeNull();
    expect(view.lowBalance).toBe(false);
  });

  it("keeps a real zero balance as 0, and low", () => {
    const view = paygWalletView(wallet({ balanceUsd: 0 }));
    expect(view.balanceUsd).toBe(0);
    expect(view.lowBalance).toBe(true);
  });

  it("is empty for a wallet with no spend or ledger", () => {
    const view = paygWalletView(wallet());
    expect(view.spend).toEqual([]);
    expect(view.ledger).toEqual([]);
  });
});
