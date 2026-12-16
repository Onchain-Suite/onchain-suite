import { describe, expect, it } from "vitest";

import { ConnectionsError } from "./connection-errors";
import {
  countsEveryLead,
  metaErrorMessage,
  metaErrorText,
  metaFormStatusLabel,
  metaFormTitle,
  metaPageToggle,
  metaSubscriptionNote,
  needsMetaReconnect,
  parkedLeadsNote,
  toMetaForms,
  toMetaLeadAdsStatus,
  toMetaPages,
} from "./meta-lead-ads";

const page = (over = {}) => ({
  pageId: "1",
  name: "Acme",
  canReadLeads: true,
  subscribed: false,
  heldByAnotherWorkspace: false,
  ...over,
});

describe("Meta Lead Ads wire", () => {
  it("reads the API.md status example", () => {
    const s = toMetaLeadAdsStatus({
      configured: true,
      connected: true,
      account: { userId: "1029384756", name: "Ada Lovelace" },
      tokenExpiresAt: "2027-02-13T10:00:00.000Z",
      reconnectRequired: false,
      pages: [
        {
          pageId: "112233445566",
          name: "Acme",
          subscribedAt: "2026-12-15T10:00:00.000Z",
          leads: 42,
          lastLeadAt: "2026-12-15T12:00:00.000Z",
          lastError: null,
          subscription: "active",
          parkedLeads: 0,
        },
      ],
      leads: 42,
      lastLeadAt: "2026-12-15T12:00:00.000Z",
    });
    expect(s.account?.name).toBe("Ada Lovelace");
    expect(s.pages[0]).toEqual({
      pageId: "112233445566",
      name: "Acme",
      subscribedAt: "2026-12-15T10:00:00.000Z",
      leads: 42,
      lastLeadAt: "2026-12-15T12:00:00.000Z",
      lastError: null,
      subscription: "active",
      parkedLeads: 0,
    });
  });

  it("reads anything missing as not connected", () => {
    expect(toMetaLeadAdsStatus(null)).toMatchObject({
      configured: false,
      connected: false,
      account: null,
      reconnectRequired: false,
      pages: [],
      leads: 0,
    });
  });

  it("never reads an unchecked Page subscription as on or off", () => {
    const pages = (subscription: unknown) =>
      toMetaLeadAdsStatus({ pages: [{ pageId: "1", subscription }] }).pages[0];
    expect(pages("unknown")?.subscription).toBe("unknown");
    expect(pages("something-new")?.subscription).toBe("unknown");
    expect(pages("active")?.subscription).toBe("active");
    expect(pages(undefined)?.subscription).toBe("unknown");
    expect(pages("missing")?.subscription).toBe("missing");
    expect(metaSubscriptionNote("unknown")).toMatch(/Couldn't check/);
    expect(metaSubscriptionNote("missing")).toMatch(/isn't sending/);
    expect(metaSubscriptionNote("active")).toBeNull();
  });

  it("says how many leads are waiting for a reconnect", () => {
    const parked = (v: unknown) =>
      toMetaLeadAdsStatus({ pages: [{ pageId: "1", parkedLeads: v }] }).pages[0]
        ?.parkedLeads;
    expect(parked(3)).toBe(3);
    expect(parked("x")).toBe(0);
    expect(parkedLeadsNote(0)).toBeNull();
    expect(parkedLeadsNote(1)).toBe(
      "1 lead waiting, it'll arrive after you reconnect or re-subscribe."
    );
    expect(parkedLeadsNote(3)).toBe(
      "3 leads waiting, they'll arrive after you reconnect or re-subscribe."
    );
  });

  it("reads Pages and forms, dropping malformed rows", () => {
    expect(
      toMetaPages({ pages: [page({ subscribed: true }), { name: "no id" }] })
    ).toEqual([page({ subscribed: true })]);
    const forms = toMetaForms({
      forms: [
        {
          formId: "987654321012345",
          name: "Waitlist",
          pageId: "1",
          pageName: "Acme",
          status: "ACTIVE",
          leads: 42,
          lastLeadAt: null,
          listId: null,
          tags: ["Meta"],
          consentMode: null,
        },
        { formId: "2", consentMode: "every_submission" },
        { formId: "3", consentMode: "always" },
        { name: "no id" },
      ],
      pagesUnavailable: ["2", 3],
    });
    expect(forms.forms).toHaveLength(3);
    expect(forms.forms[0]?.tags).toEqual(["Meta"]);
    expect(forms.forms.map((f) => f.consentMode)).toEqual([
      null,
      "every_submission",
      null,
    ]);
    expect(forms.forms.map((f) => countsEveryLead(f.consentMode))).toEqual([
      false,
      true,
      false,
    ]);
    expect(forms.pagesUnavailable).toEqual(["2"]);
  });
});

describe("Meta Lead Ads copy", () => {
  it("has plain copy for every backend code", () => {
    for (const code of [
      "META_LEAD_ADS_NOT_CONNECTED",
      "META_LEAD_ADS_RECONNECT_REQUIRED",
      "META_GRAPH_ERROR",
      "META_PAGE_IN_USE",
      "META_PAGE_NOT_FOUND",
      "META_PAGE_TASK_MISSING",
      "META_LEAD_ADS_INVALID",
    ]) {
      const text = metaErrorMessage(code);
      expect(text, code).toBeTruthy();
      expect(text).not.toContain(code);
    }
    expect(metaErrorMessage("SOMETHING_ELSE")).toBeNull();
  });

  it("falls back to the server's message for an unknown code", () => {
    expect(metaErrorText(new ConnectionsError("Boom", "X", 500))).toBe("Boom");
    expect(
      metaErrorText(new ConnectionsError("x", "META_PAGE_IN_USE", 409))
    ).toMatch(/Another OnchainSuite workspace/);
  });

  it("knows a reconnect is due from its code", () => {
    expect(
      needsMetaReconnect(
        new ConnectionsError("x", "META_LEAD_ADS_RECONNECT_REQUIRED", 409)
      )
    ).toBe(true);
    expect(needsMetaReconnect(new Error("x"))).toBe(false);
  });

  it("disables a Page another workspace holds or that cannot read leads", () => {
    expect(metaPageToggle(page())).toEqual({ disabled: false, reason: null });
    expect(
      metaPageToggle(page({ heldByAnotherWorkspace: true }))
    ).toMatchObject({
      disabled: true,
      reason: expect.stringMatching(/Another/),
    });
    expect(metaPageToggle(page({ canReadLeads: false }))).toMatchObject({
      disabled: true,
      reason: expect.stringMatching(/Advertise task/),
    });
    // Already on: it can always be switched off, with a warning.
    expect(
      metaPageToggle(page({ subscribed: true, canReadLeads: false }))
    ).toMatchObject({
      disabled: false,
      reason: expect.stringMatching(/no longer/),
    });
  });

  it("names forms and their status plainly", () => {
    expect(metaFormTitle({ formId: "9", name: null })).toBe("Form 9");
    expect(metaFormTitle({ formId: "9", name: "Waitlist" })).toBe("Waitlist");
    expect(metaFormStatusLabel("ACTIVE")).toBeNull();
    expect(metaFormStatusLabel("ARCHIVED")).toBe("Archived");
    expect(metaFormStatusLabel(null)).toBeNull();
  });
});
