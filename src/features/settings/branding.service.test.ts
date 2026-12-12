import { beforeEach, describe, expect, it, vi } from "vitest";

import { brandingService } from "./branding.service";

const api = vi.hoisted(() => ({ put: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: api }));

describe("brandingService.updateBrandColor", () => {
  beforeEach(() => api.put.mockReset());

  it("puts the colour with the org headers", async () => {
    api.put.mockResolvedValue({ data: {} });
    const headers = { "x-org-id": "org-1" };
    await brandingService.updateBrandColor("#112233", headers);
    expect(api.put).toHaveBeenCalledWith(
      "/organization/branding/colors",
      { brandColor: "#112233" },
      { headers }
    );
  });

  it("sends no headers when no org is selected", async () => {
    api.put.mockResolvedValue({ data: {} });
    await brandingService.updateBrandColor("#112233", undefined);
    expect(api.put).toHaveBeenCalledWith(
      "/organization/branding/colors",
      { brandColor: "#112233" },
      { headers: undefined }
    );
  });

  it("lets a rejection through for the caller to toast", async () => {
    api.put.mockRejectedValueOnce(new Error("Invalid colour"));
    await expect(
      brandingService.updateBrandColor("nope", undefined)
    ).rejects.toThrow("Invalid colour");
  });
});
