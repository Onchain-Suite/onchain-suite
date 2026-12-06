import { beforeEach, describe, expect, it, vi } from "vitest";

import { formsService } from "./forms.service";

const requestMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api-client", () => ({ apiClient: { request: requestMock } }));
vi.mock("@/lib/utils", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  getSelectedOrganizationId: () => "org-default",
}));

const ok = (data: unknown) => Promise.resolve({ data });
const failure = (response?: unknown, message = "Network Error"): Error =>
  Object.assign(new Error(message), { response });

describe("formsService", () => {
  beforeEach(() => {
    requestMock.mockReset();
  });

  it("exposes every previously public method", () => {
    expect(Object.keys(formsService).sort()).toEqual(
      [
        "connectForm",
        "createForm",
        "deleteForm",
        "exportSubmissionsCsv",
        "getForm",
        "getFormAnalytics",
        "listForms",
        "listSubmissions",
        "updateForm",
      ].sort()
    );
  });

  it("sends org + silent-error headers, explicit org wins", async () => {
    requestMock.mockReturnValue(ok({ success: true, data: [] }));
    await formsService.listForms();
    await formsService.listForms("org-x");
    expect(requestMock.mock.calls[0][0]).toMatchObject({
      method: "GET",
      url: "/forms",
      headers: { "x-org-id": "org-default", "x-onchain-silent-error": "1" },
    });
    expect(requestMock.mock.calls[1][0].headers["x-org-id"]).toBe("org-x");
  });

  describe("listForms envelope handling", () => {
    it.each([
      ["enveloped array", { success: true, data: [{ id: "a" }] }, 1],
      ["bare array", [{ id: "a" }], 1],
      ["data.items", { data: { items: [{ id: "a" }] } }, 1],
      ["data.submissions", { data: { submissions: [{ id: "a" }] } }, 1],
      ["nested data.data", { data: { data: [{ id: "a" }] } }, 1],
      ["empty list", { success: true, data: [] }, 0],
      ["null payload", null, 0],
      ["string payload", "oops", 0],
      ["object without list", { data: { nope: true } }, 0],
    ])("%s", async (_n, payload, len) => {
      requestMock.mockReturnValue(ok(payload));
      expect(await formsService.listForms()).toHaveLength(len);
    });
  });

  it("unwraps getForm and posts/patches/deletes with the right urls", async () => {
    requestMock.mockReturnValue(ok({ data: { id: "f1" } }));
    expect(await formsService.getForm("f1")).toEqual({ id: "f1" });
    await formsService.createForm({ name: "n" });
    await formsService.updateForm("f1", { status: "paused" });
    await formsService.connectForm("f1");
    await formsService.deleteForm("f1");
    const calls = requestMock.mock.calls.map((c) => [
      c[0].method,
      c[0].url,
      c[0].data,
    ]);
    expect(calls).toEqual([
      ["GET", "/forms/f1", undefined],
      ["POST", "/forms", { name: "n" }],
      ["PATCH", "/forms/f1", { status: "paused" }],
      ["POST", "/forms/f1/connect", undefined],
      ["DELETE", "/forms/f1", undefined],
    ]);
  });

  describe("errors", () => {
    it.each([
      [
        "nested error.message (4xx)",
        { data: { error: { message: "Bad" } } },
        "Bad",
      ],
      ["top-level message (5xx)", { data: { message: "Boom" } }, "Boom"],
      ["string body", { data: "gateway down" }, "gateway down"],
      ["no response body", undefined, "Network Error"],
    ])("%s", async (_n, response, msg) => {
      requestMock.mockRejectedValue(failure(response));
      const err = await formsService.getForm("f1").catch((e: Error) => e);
      expect(err).toBeInstanceOf(Error);
      expect((err as Error).message).toBe(msg);
      expect((err as Error).cause).toBeDefined();
    });
  });

  describe("listSubmissions", () => {
    it("defaults paging, normalizes both row shapes, drops malformed rows", async () => {
      requestMock.mockReturnValue(
        ok({
          data: {
            total: 9,
            items: [
              {
                id: "1",
                values: { email: "a@b.c", name: "x" },
                walletVerified: true,
                walletAddress: "0x1",
                createdAt: "t",
              },
              { id: "2", data: { x: "h" }, verified: true, channels: ["x", 5] },
              { id: 3 },
              null,
              "str",
              { values: {} },
            ],
          },
        })
      );
      const page = await formsService.listSubmissions("f1");
      expect(requestMock.mock.calls[0][0]).toMatchObject({
        url: "/forms/f1/submissions",
        params: { page: 1, limit: 25 },
      });
      expect(page.total).toBe(9);
      expect(page.items.map((i) => i.id)).toEqual(["1", "2"]);
      expect(page.items[0]).toMatchObject({
        formId: "f1",
        channels: ["email"],
        verified: true,
        walletAddress: "0x1",
        data: { email: "a@b.c", name: "x" },
      });
      expect(page.items[1]).toMatchObject({
        channels: ["x"],
        verified: true,
        walletAddress: null,
        createdAt: "",
      });
    });

    it("falls back to item count on missing total and handles empty/malformed", async () => {
      requestMock.mockReturnValue(ok({ data: { items: [{ id: "1" }] } }));
      expect(
        (await formsService.listSubmissions("f", { page: 2, limit: 5 })).total
      ).toBe(1);
      requestMock.mockReturnValue(ok(null));
      expect(await formsService.listSubmissions("f")).toEqual({
        items: [],
        total: 0,
        page: 1,
        limit: 25,
      });
    });

    it("propagates errors", async () => {
      requestMock.mockRejectedValue(failure({ data: { message: "nope" } }));
      await expect(formsService.listSubmissions("f")).rejects.toThrow("nope");
    });
  });

  it("exportSubmissionsCsv requests a blob", async () => {
    const blob = new Blob(["a"]);
    requestMock.mockReturnValue(ok(blob));
    expect(await formsService.exportSubmissionsCsv("f1")).toBe(blob);
    expect(requestMock.mock.calls[0][0]).toMatchObject({
      url: "/forms/f1/submissions/export.csv",
      responseType: "blob",
    });
  });

  describe("getFormAnalytics", () => {
    it("parses present fields only and sends range", async () => {
      requestMock.mockReturnValue(
        ok({
          views: 10,
          starts: "3",
          completions: Number.NaN,
          bySource: [{ source: "x", views: 2 }, { source: 1, views: 2 }, null],
          doubleOptIn: true,
          confirmed: 4,
          biggestDropOff: 7,
        })
      );
      const r = await formsService.getFormAnalytics("f1", "7d");
      expect(requestMock.mock.calls[0][0].params).toEqual({ range: "7d" });
      expect(r).toMatchObject({
        views: 10,
        starts: undefined,
        completions: undefined,
        bySource: [{ source: "x", views: 2 }],
        doubleOptIn: true,
        confirmed: 4,
        biggestDropOff: undefined,
        range: "7d",
      });
    });

    it("returns an empty funnel on 404/500 instead of throwing", async () => {
      requestMock.mockRejectedValue(failure({ status: 404, data: {} }));
      expect(await formsService.getFormAnalytics("f", "all")).toEqual({
        range: "all",
      });
    });

    it("tolerates a non-object payload", async () => {
      requestMock.mockReturnValue(ok("junk"));
      expect(await formsService.getFormAnalytics("f", "30d")).toMatchObject({
        range: "30d",
        views: undefined,
      });
    });
  });
});
