import { describe, expect, it } from "vitest";

import {
  commerceErrorMessage,
  commerceErrorText,
  normalizeShopDomain,
  normalizeStoreUrl,
  pausedNote,
  supportsPause,
  tagsError,
  toCommerceSettings,
  toCommerceSettingsBody,
  toCommerceStatus,
} from "./commerce";
import { ConnectionsError } from "./connection-errors";

describe("normalizeShopDomain", () => {
  it.each([
    ["acme", "acme.myshopify.com"],
    ["  Acme-Store ", "acme-store.myshopify.com"],
    ["acme.myshopify.com", "acme.myshopify.com"],
    ["https://acme.myshopify.com/admin/orders", "acme.myshopify.com"],
    ["admin.shopify.com/store/acme/products", "acme.myshopify.com"],
    ["https://admin.shopify.com/store/acme", "acme.myshopify.com"],
  ])("%s -> %s", (input, out) => {
    expect(normalizeShopDomain(input)).toBe(out);
  });

  it.each(["", "acme.com", "-acme", "acme store", "shop.example.org"])(
    "refuses %j",
    (input) => {
      expect(normalizeShopDomain(input)).toBeNull();
    }
  );
});

describe("normalizeStoreUrl", () => {
  it("adds https and drops the trailing slash", () => {
    expect(normalizeStoreUrl("shop.example.com/")).toEqual({
      url: "https://shop.example.com",
    });
    expect(normalizeStoreUrl("https://example.com/store/")).toEqual({
      url: "https://example.com/store",
    });
  });

  it("refuses http and junk", () => {
    expect(normalizeStoreUrl("http://shop.example.com")).toEqual({
      error: "Use the store's https:// address.",
    });
    expect(normalizeStoreUrl("")).toHaveProperty("error");
    expect(normalizeStoreUrl("localhost")).toHaveProperty("error");
  });
});

describe("commerce copy", () => {
  it("has human copy for the codes the UI meets", () => {
    for (const code of [
      "SHOPIFY_SHOP_IN_USE",
      "invalid_shop",
      "SHOPIFY_INVALID_SHOP",
      "WOOCOMMERCE_PERMALINKS",
      "WOOCOMMERCE_READ_ONLY_KEYS",
      "COMMERCE_SYNC_RUNNING",
      "COMMERCE_SYNC_PAUSED",
    ]) {
      expect(commerceErrorMessage(code)).toBeTruthy();
    }
    expect(commerceErrorMessage("SOMETHING_ELSE")).toBeNull();
    expect(
      commerceErrorText(new ConnectionsError("raw", "SHOPIFY_SHOP_IN_USE", 409))
    ).toMatch(/another OnchainSuite workspace/);
    expect(commerceErrorText(new ConnectionsError("raw", "X", 400))).toBe(
      "raw"
    );
  });

  it("limits tags as the backend does", () => {
    expect(tagsError(["vip"])).toBeNull();
    expect(tagsError(Array.from({ length: 21 }, (_, i) => `t${i}`))).toBe(
      "Up to 20 tags."
    );
    expect(tagsError(["x".repeat(65)])).toMatch(/64/);
  });
});

describe("toCommerceStatus", () => {
  it("reads a full status", () => {
    const s = toCommerceStatus({
      connected: true,
      store: { domain: "acme.myshopify.com", name: "Acme", currency: "USD" },
      sync: {
        state: "live",
        customers: 12,
        orders: 30,
        startedAt: "2026-12-15T10:00:00Z",
        finishedAt: null,
        lastEventAt: null,
        error: null,
      },
      webhooks: "active",
      needsConsentDeclaration: false,
    });
    expect(s.connected).toBe(true);
    expect(s.store?.name).toBe("Acme");
    expect(s.sync.state).toBe("live");
    // No `paused` from the server: it has no pause, so none is offered.
    expect(s.paused).toBeUndefined();
    expect(supportsPause(s)).toBe(false);
    expect(supportsPause(toCommerceStatus({ paused: false }))).toBe(true);
  });

  it("reads paused from either field and survives junk", () => {
    expect(
      toCommerceStatus({ paused: true, sync: { state: "live" } }).sync.state
    ).toBe("paused");
    expect(toCommerceStatus({ sync: { state: "paused" } }).paused).toBe(true);
    const junk = toCommerceStatus("nope");
    expect(junk.connected).toBe(false);
    expect(junk.sync.state).toBe("idle");
    expect(junk.webhooks).toBe("missing");
  });
});

describe("commerce settings", () => {
  it("defaults what is missing", () => {
    expect(toCommerceSettings({})).toEqual({
      listId: null,
      tags: [],
      ordersSince: "90d",
      importNonSubscribed: false,
      saved: false,
      updatedAt: null,
    });
  });

  it("never sends importNonSubscribed for WooCommerce", () => {
    const body = {
      listId: "l1",
      tags: ["a"],
      ordersSince: "all" as const,
      importNonSubscribed: true,
    };
    expect(
      toCommerceSettingsBody("woocommerce", body).importNonSubscribed
    ).toBe(false);
    expect(toCommerceSettingsBody("shopify", body).importNonSubscribed).toBe(
      true
    );
  });
});

describe("pausedNote", () => {
  it("says opt-outs still apply and resume starts no Loops", () => {
    const shop = pausedNote("shopify").join(" ");
    expect(shop).toMatch(/unsubscribes in Shopify is still suppressed/);
    expect(shop).toMatch(/no Loops start/);
    expect(shop).toMatch(/Reconnecting the store also resumes it/);
    const woo = pausedNote("woocommerce").join(" ");
    expect(woo).not.toMatch(/Shopify/);
    expect(woo).toMatch(/WooCommerce/);
  });
});
