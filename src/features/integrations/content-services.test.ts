import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { canvaService } from "./canva.service";
import { figmaService } from "./figma.service";

const requestSpy = vi.spyOn(apiClient, "request");
afterEach(() => requestSpy.mockReset());

const ok = (data: unknown) => ({ data: { success: true, data } });

describe("canvaService", () => {
  it("searches with the query and continuation, and passes the signal", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({
        items: [
          { id: "d1", title: "Hero", thumbnailUrl: null, updatedAt: null },
        ],
        continuation: "next",
      })
    );
    const ctrl = new AbortController();
    const page = await canvaService.designs(
      { query: " logo ", continuation: "c1" },
      ctrl.signal,
      "org_1"
    );
    expect(page.continuation).toBe("next");
    expect(requestSpy.mock.calls[0]?.[0]).toMatchObject({
      url: "/organization/integrations/canva/designs",
      params: { query: "logo", continuation: "c1" },
      signal: ctrl.signal,
    });
  });

  it("refuses an export with no image rather than insert an empty block", async () => {
    requestSpy.mockResolvedValueOnce(ok({ width: 10, height: 10 }));
    await expect(
      canvaService.export("d1", 1, undefined, "org_1")
    ).rejects.toMatchObject({ code: "BAD_RESPONSE" });
    expect(requestSpy.mock.calls[0]?.[0]).toMatchObject({
      method: "POST",
      url: "/organization/integrations/canva/designs/d1/export",
      data: { page: 1 },
    });
  });
});

describe("figmaService", () => {
  it("lists frames for the pasted link", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({
        fileName: "Launch",
        frames: [
          { id: "1:2", name: "Hero", page: "Email", thumbnailUrl: null },
        ],
      })
    );
    const list = await figmaService.frames(
      "https://www.figma.com/design/x",
      undefined,
      "org_1"
    );
    expect(list.frames[0]).toMatchObject({ id: "1:2", page: "Email" });
    expect(requestSpy.mock.calls[0]?.[0]).toMatchObject({
      url: "/organization/integrations/figma/frames",
      params: { fileUrl: "https://www.figma.com/design/x" },
    });
  });

  it("imports one frame at the chosen scale", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({
        url: "https://assets.example/f.png",
        width: 1200,
        height: 800,
        name: "Hero",
      })
    );
    const body = {
      fileUrl: "https://www.figma.com/design/x",
      frameId: "1:2",
      scale: 2 as const,
    };
    await expect(
      figmaService.import(body, undefined, "org_1")
    ).resolves.toEqual({
      url: "https://assets.example/f.png",
      width: 1200,
      height: 800,
      name: "Hero",
    });
    expect(requestSpy.mock.calls[0]?.[0]).toMatchObject({
      method: "POST",
      url: "/organization/integrations/figma/import",
      data: body,
    });
  });
});
