import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { emailEditorKeys, emailEditorQueries } from "./email-editor.queries";

const campaigns = vi.hoisted(() => ({
  getEditorContent: vi.fn(),
  getContent: vi.fn(),
}));
const templates = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/campaigns", () => ({ campaignsService: campaigns }));
vi.mock("@/templates", () => ({ templatesService: templates }));
vi.mock("@/lib/utils", () => ({
  extractEmailContent: (c: unknown) => c ?? {},
}));
vi.mock("./utils/load-design", () => ({
  loadDesign: (c: unknown) => ({ loaded: c }),
}));

const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

beforeEach(() => vi.resetAllMocks());

describe("emailEditorKeys.source", () => {
  it("keeps the exact shape the inline literal had", () => {
    expect(emailEditorKeys.source("c1", "t1", "o")).toEqual([
      "email-editor",
      "source",
      "c1",
      "t1",
      "o",
    ]);
  });

  it("missing template and org become empty strings", () => {
    expect(emailEditorKeys.source("c1")).toEqual([
      "email-editor",
      "source",
      "c1",
      "",
      "",
    ]);
  });

  it("queryKey equals the factory key; opened once and not kept", () => {
    const o = emailEditorQueries.source({ campaignId: "c1", orgId: "o" });
    expect(o.queryKey).toEqual(emailEditorKeys.source("c1", undefined, "o"));
    expect(o.staleTime).toBe(Infinity);
    expect(o.gcTime).toBe(0);
  });
});

describe("emailEditorQueries.source queryFn", () => {
  it("opens the campaign's own design when there is no template", async () => {
    campaigns.getEditorContent.mockResolvedValue({ html: "<p>hi</p>" });
    campaigns.getContent.mockResolvedValue({ previewText: "pre" });
    const r = await client().fetchQuery(
      emailEditorQueries.source({ campaignId: "c1", orgId: "o" })
    );
    expect(campaigns.getEditorContent).toHaveBeenCalledWith("c1", "o");
    expect(templates.get).not.toHaveBeenCalled();
    expect(r.preheader).toBe("pre");
  });

  it("falls back to the campaign when the template is empty", async () => {
    templates.get.mockResolvedValue({});
    campaigns.getEditorContent.mockResolvedValue({ html: "<p>c</p>" });
    campaigns.getContent.mockResolvedValue(null);
    const r = await client().fetchQuery(
      emailEditorQueries.source({ campaignId: "c1", templateId: "t1" })
    );
    expect(templates.get).toHaveBeenCalledWith("t1", undefined);
    expect(campaigns.getEditorContent).toHaveBeenCalled();
    expect(r.preheader).toBe("");
  });

  it("propagates a rejection from the primary source", async () => {
    campaigns.getEditorContent.mockRejectedValue(new Error("gone"));
    campaigns.getContent.mockResolvedValue(null);
    await expect(
      client().fetchQuery(emailEditorQueries.source({ campaignId: "c1" }))
    ).rejects.toThrow("gone");
  });
});
