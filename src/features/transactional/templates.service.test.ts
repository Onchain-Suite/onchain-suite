import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { templatesService } from "./templates.service";

vi.mock("@/lib/api-client", () => ({
  apiClient: { request: vi.fn() },
}));

const request = vi.mocked(apiClient.request);

const respond = (data: unknown) =>
  request.mockResolvedValueOnce({ data: { success: true, data } } as never);

const sentConfig = () =>
  request.mock.calls[request.mock.calls.length - 1][0] as {
    method: string;
    url: string;
    data?: unknown;
    headers: Record<string, string>;
  };

const TEMPLATE = {
  id: "tpl_1",
  name: "Welcome",
  alias: "welcome",
  draft: {
    subject: "Hi {{ name }}",
    html: "<p>Hi</p>",
    text: null,
    variables: [
      { name: "name", required: true },
      { name: "brand", default: "Acme" },
      "loose",
      { required: true },
    ],
  },
  latest_version: 3,
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-02T00:00:00.000Z",
  archived_at: null,
};

beforeEach(() => request.mockReset());

describe("templatesService", () => {
  it("lists with q, cursor and limit, and keeps the cursor only with has_more", async () => {
    respond({
      data: [TEMPLATE, { name: "no id" }],
      has_more: true,
      next_cursor: "c2",
    });
    const page = await templatesService.list(" wel ", "c1", "org_1");
    const cfg = sentConfig();
    expect(cfg.method).toBe("GET");
    expect(cfg.url).toBe("/emails/templates?limit=50&q=wel&cursor=c1");
    expect(cfg.headers["x-org-id"]).toBe("org_1");
    expect(page.has_more).toBe(true);
    expect(page.next_cursor).toBe("c2");
    expect(page.data).toEqual([
      {
        id: "tpl_1",
        name: "Welcome",
        alias: "welcome",
        subject: "Hi {{ name }}",
        latest_version: 3,
        created_at: "2026-12-01T00:00:00.000Z",
        updated_at: "2026-12-02T00:00:00.000Z",
        archived_at: null,
      },
    ]);
  });

  it("tolerates a bare array and a page-numbered list", async () => {
    respond([TEMPLATE]);
    expect((await templatesService.list("", null)).data).toHaveLength(1);
    respond({ data: [TEMPLATE], total: 1 });
    const page = await templatesService.list("", null);
    expect(page).toMatchObject({ has_more: false, next_cursor: null });
  });

  it("reads the draft nested or flat, and normalises variables", async () => {
    respond(TEMPLATE);
    const t = await templatesService.get("welcome");
    expect(sentConfig().url).toBe("/emails/templates/welcome");
    expect(t.draft.variables).toEqual([
      { name: "name", required: true, default: null },
      { name: "brand", required: false, default: "Acme" },
      { name: "loose", required: false, default: null },
    ]);
    expect(t.draft.text).toBeNull();

    const { draft, ...flat } = TEMPLATE;
    respond({ ...flat, ...draft, latest_version: null, published_version: 2 });
    const t2 = await templatesService.get("tpl_1");
    expect(t2.draft.subject).toBe("Hi {{ name }}");
    expect(t2.latest_version).toBe(2);
  });

  it("encodes the key in the path", async () => {
    respond(TEMPLATE);
    await templatesService.get("a/b");
    expect(sentConfig().url).toBe("/emails/templates/a%2Fb");
  });

  it("creates, edits the draft, publishes and archives on the right routes", async () => {
    respond(TEMPLATE);
    await templatesService.create({ name: "W", subject: "s", html: "<p/>" });
    expect(sentConfig()).toMatchObject({
      method: "POST",
      url: "/emails/templates",
      data: { name: "W", subject: "s", html: "<p/>" },
    });

    respond(TEMPLATE);
    await templatesService.update("tpl_1", { subject: "new" });
    expect(sentConfig()).toMatchObject({
      method: "PATCH",
      url: "/emails/templates/tpl_1",
      data: { subject: "new" },
    });

    respond({ n: 4, subject: "s", html: null, text: "t", created_at: "d" });
    const v = await templatesService.publish("tpl_1");
    expect(sentConfig()).toMatchObject({
      method: "POST",
      url: "/emails/templates/tpl_1/publish",
    });
    expect(v).toMatchObject({ version: 4, published_at: "d", text: "t" });

    respond(null);
    await templatesService.archive("tpl_1");
    expect(sentConfig()).toMatchObject({
      method: "DELETE",
      url: "/emails/templates/tpl_1",
    });
  });

  it("sorts versions newest first and drops rows with no number", async () => {
    respond({
      data: [
        { version: 1, subject: "a", published_at: "x" },
        { version: 3, subject: "c", published_at: "z" },
        { subject: "no number" },
        { version: 2, subject: "b", published_at: "y" },
      ],
    });
    const vs = await templatesService.versions("tpl_1");
    expect(vs.map((v) => v.version)).toEqual([3, 2, 1]);
  });

  it("validates with variables and version, and normalises warnings", async () => {
    respond({
      subject: "Hi Ada",
      html: "<p>Hi Ada</p>",
      text: "",
      missing: ["code", 5],
      unknown: ["extra"],
      warnings: [
        "Code appears twice",
        { code: "OTP_CODE_IN_IMAGE", message: "Code is inside an <img>" },
        { code: "EMPTY" },
      ],
    });
    const r = await templatesService.validate("tpl_1", {
      variables: { name: "Ada" },
      version: 2,
    });
    expect(sentConfig()).toMatchObject({
      method: "POST",
      url: "/emails/templates/tpl_1/validate",
      data: { variables: { name: "Ada" }, version: 2 },
    });
    expect(r).toEqual({
      subject: "Hi Ada",
      html: "<p>Hi Ada</p>",
      text: null,
      missing: ["code"],
      unknown: ["extra"],
      warnings: [
        { code: null, message: "Code appears twice" },
        { code: "OTP_CODE_IN_IMAGE", message: "Code is inside an <img>" },
      ],
    });
  });
});
