import { describe, expect, it } from "vitest";

import { ConnectionsError } from "./connection-errors";
import {
  isWordPressFormKey,
  toWordPressEndpoint,
  toWordPressForms,
  toWordPressTestSummary,
  wordpressDeliveryErrorCopy,
  wordpressErrorText,
  wordpressFormTitle,
  wordpressOptInText,
  wordpressPluginLabel,
  wordpressTestFindings,
  wordpressUrlWith,
} from "./wordpress";

const EM_DASH = String.fromCharCode(0x2014);
const URL_BASE =
  "https://api.onchainsuite.com/api/v1/integrations/wordpress/submissions/wpk_abc";

const TEST = {
  at: "2026-12-15T10:00:00.000Z",
  plugin: "elementor",
  formKey: "shop:3",
  formName: "Newsletter",
  emailFound: true,
  walletFound: false,
  nameFound: true,
  phoneFound: false,
  optIn: "declined",
  fieldKeys: ["email", "name", "newsletter"],
  wouldStore: true,
};

describe("WordPress wire", () => {
  it("reads the API.md endpoint shape as is", () => {
    const raw = {
      url: URL_BASE,
      key: "k_secret",
      createdAt: "2026-12-15T09:00:00.000Z",
      deliveries: 2,
      lastDeliveryAt: "2026-12-15T11:00:00.000Z",
      lastTestAt: TEST.at,
      lastTest: TEST,
      lastError: "WORDPRESS_REPLAY_FAILED",
      lastErrorAt: "2026-12-15T12:00:00.000Z",
    };
    expect(toWordPressEndpoint(raw)).toEqual(raw);
  });

  it("reads no endpoint yet as null", () => {
    expect(toWordPressEndpoint(null)).toBeNull();
    expect(toWordPressEndpoint({ url: URL_BASE })).toBeNull();
  });

  it("reads an unknown plugin or opt-in conservatively", () => {
    const t = toWordPressTestSummary({
      ...TEST,
      plugin: "ninja",
      optIn: "maybe",
    });
    expect(t?.plugin).toBe("generic");
    expect(t?.optIn).toBe("absent");
  });

  it("reads forms with the default and consent modes", () => {
    expect(
      toWordPressForms({
        default: { listId: null, tags: [], consentMode: "every_submission" },
        forms: [
          {
            formKey: "3",
            name: null,
            leads: 5,
            lastLeadAt: null,
            listId: "seg_1",
            tags: ["wp"],
            consentMode: "bogus",
          },
          { name: "no key" },
        ],
      })
    ).toEqual({
      default: { listId: null, tags: [], consentMode: "every_submission" },
      forms: [
        {
          formKey: "3",
          name: null,
          leads: 5,
          lastLeadAt: null,
          listId: "seg_1",
          tags: ["wp"],
          consentMode: null,
        },
      ],
    });
  });
});

describe("WordPress URL options", () => {
  it("adds site, form and test in the documented order", () => {
    expect(wordpressUrlWith(URL_BASE, {})).toBe(URL_BASE);
    expect(wordpressUrlWith(URL_BASE, { test: true })).toBe(
      `${URL_BASE}?test=1`
    );
    expect(
      wordpressUrlWith(URL_BASE, { site: "shop", form: "newsletter" })
    ).toBe(`${URL_BASE}?site=shop&form=newsletter`);
  });

  it("leaves out a name the backend would refuse", () => {
    expect(wordpressUrlWith(URL_BASE, { site: "my shop", form: " " })).toBe(
      URL_BASE
    );
    expect(isWordPressFormKey("a.b:c-d_e")).toBe(true);
    expect(isWordPressFormKey("x".repeat(65))).toBe(false);
    expect(isWordPressFormKey("*")).toBe(false);
  });
});

describe("WordPress copy", () => {
  it("explains every delivery error, the replay ones included", () => {
    expect(wordpressDeliveryErrorCopy("LEAD_REPLAY_QUEUED").tone).toBe("info");
    const failed = wordpressDeliveryErrorCopy("WORDPRESS_REPLAY_FAILED");
    expect(failed.tone).toBe("destructive");
    expect(failed.text).toMatch(/lost/);
    for (const code of [
      "WORDPRESS_KEY_MISMATCH",
      "WORDPRESS_BODY_INVALID",
      "WORDPRESS_NO_IDENTITY",
      "WORDPRESS_REFUSED",
      "WORDPRESS_RETRY",
    ]) {
      expect(wordpressDeliveryErrorCopy(code).text).not.toContain(code);
    }
    expect(wordpressDeliveryErrorCopy("WP_NEW").text).toContain("WP_NEW");
  });

  it("says a test with only a wallet is enough, and names its fields", () => {
    const t = toWordPressTestSummary({
      ...TEST,
      emailFound: false,
      walletFound: true,
    });
    expect(t).not.toBeNull();
    if (!t) return;
    expect(wordpressTestFindings(t)).toContainEqual({
      label: "Wallet",
      found: true,
    });
    expect(wordpressPluginLabel(t.plugin)).toBe("Elementor");
    expect(wordpressPluginLabel("generic")).toBe("A form plugin");
  });

  it("only treats a ticked box as an opt-in", () => {
    expect(wordpressOptInText("granted")).toMatch(/opted in/);
    expect(wordpressOptInText("declined")).toMatch(/pending/);
    expect(wordpressOptInText("absent")).toMatch(/sign-up form/);
  });

  it("maps the settings error code and falls back to the server's words", () => {
    expect(
      wordpressErrorText(new ConnectionsError("x", "WORDPRESS_INVALID", 400))
    ).toMatch(/64 characters/);
    expect(wordpressErrorText(new ConnectionsError("Nope", "OTHER", 500))).toBe(
      "Nope"
    );
  });

  it("titles a form by name, else by key", () => {
    expect(wordpressFormTitle({ formKey: "3", name: null })).toBe("Form 3");
    expect(wordpressFormTitle({ formKey: "3", name: "Join" })).toBe("Join");
  });

  it("never uses an em-dash", () => {
    const all = [
      "LEAD_REPLAY_QUEUED",
      "WORDPRESS_REPLAY_FAILED",
      "WORDPRESS_KEY_MISMATCH",
      "WORDPRESS_NO_IDENTITY",
    ]
      .map((c) => wordpressDeliveryErrorCopy(c).text)
      .concat(
        (["granted", "declined", "absent"] as const).map(wordpressOptInText)
      )
      .join(" ");
    expect(all).not.toContain(EM_DASH);
  });
});
