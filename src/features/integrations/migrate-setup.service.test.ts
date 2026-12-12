import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import type { MigrateSettings } from "./contracts";
import { migrateSetupService } from "./migrate-setup.service";

const requestSpy = vi.spyOn(apiClient, "request");

function axiosError(status: number, body: unknown): AxiosError<unknown> {
  return {
    isAxiosError: true,
    message: "Request failed",
    name: "AxiosError",
    response: { data: body, status },
  } as unknown as AxiosError<unknown>;
}

const settings: MigrateSettings = {
  selection: { mode: "some", collectionIds: ["l1"] },
  includeUnsubscribed: false,
  activeSinceDays: null,
  fieldMap: [{ source: "EMAIL", target: "email", createField: false }],
  duplicates: "update",
  sourceTag: "from-mailchimp",
  consent: "keep",
  schedule: "once",
};

afterEach(() => {
  requestSpy.mockReset();
});

describe("migrateSetupService.discover", () => {
  it("reads with the org header and unwraps the envelope", async () => {
    requestSpy.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          account: { label: "Acme" },
          collections: [{ id: "l1", name: "Main", kind: "list", count: 3 }],
          fields: [],
          supports: { unsubscribed: true, activeSince: false, schedule: true },
        },
      },
    });

    const d = await migrateSetupService.discover(
      "mailchimp",
      undefined,
      "org_1"
    );
    expect(d?.account.label).toBe("Acme");
    expect(d?.collections).toHaveLength(1);
    expect(d?.supports).toEqual({
      unsubscribed: true,
      activeSince: false,
      schedule: true,
    });
    const config = requestSpy.mock.calls[0]?.[0];
    expect(config?.method).toBe("GET");
    expect(config?.url).toBe(
      "/organization/integrations/migrate/mailchimp/discover"
    );
    expect(config?.headers).toMatchObject({ "x-org-id": "org_1" });
    expect(config?.timeout).toBeGreaterThan(0);
  });

  it("is null on a 404: setup is not available yet", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, { message: "Cannot GET /x" })
    );
    await expect(
      migrateSetupService.discover("mailchimp", undefined, "org_1")
    ).resolves.toBeNull();
  });

  it("throws any other failure", async () => {
    requestSpy.mockRejectedValueOnce(axiosError(500, { message: "boom" }));
    await expect(
      migrateSetupService.discover("mailchimp", undefined, "org_1")
    ).rejects.toThrow("boom");
  });
});

describe("migrateSetupService.settings", () => {
  it("is null on a 404", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, { message: "No setup for this connector" })
    );
    await expect(
      migrateSetupService.settings("kit", undefined, "org_1")
    ).resolves.toBeNull();
  });

  it("reads saved and updatedAt from the settings state", async () => {
    requestSpy.mockResolvedValueOnce({
      data: {
        success: true,
        data: { ...settings, fieldMap: [], saved: false, updatedAt: null },
      },
    });
    const s = await migrateSetupService.settings("kit", undefined, "org_1");
    expect(s?.saved).toBe(false);
    expect(s?.updatedAt).toBeNull();
  });

  it("PUTs the settings and reads the saved answer", async () => {
    requestSpy.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          ...settings,
          schedule: "daily",
          saved: true,
          updatedAt: "2026-12-12T09:00:00.000Z",
        },
      },
    });
    const out = await migrateSetupService.saveSettings(
      "kit",
      settings,
      "org_1"
    );
    expect(out.schedule).toBe("daily");
    expect(out.saved).toBe(true);
    expect(out.updatedAt).toBe("2026-12-12T09:00:00.000Z");
    const config = requestSpy.mock.calls[0]?.[0];
    expect(config?.method).toBe("PUT");
    expect(config?.url).toBe("/organization/integrations/migrate/kit/settings");
    expect(config?.data).toEqual(settings);
  });
});

describe("migrateSetupService.preview", () => {
  it("POSTs the settings and keeps only well-formed rows", async () => {
    requestSpy.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          rows: [
            {
              email: "a@b.co",
              wallet: null,
              name: "Ada",
              collections: ["Main"],
              fields: { name: "Ada", n: 3 },
            },
            "junk",
          ],
          total: 42,
        },
      },
    });
    const p = await migrateSetupService.preview(
      "beehiiv",
      settings,
      undefined,
      "org_1"
    );
    expect(p.total).toBe(42);
    expect(p.rows).toEqual([
      {
        email: "a@b.co",
        wallet: null,
        name: "Ada",
        collections: ["Main"],
        fields: { name: "Ada" },
      },
    ]);
    const config = requestSpy.mock.calls[0]?.[0];
    expect(config?.method).toBe("POST");
    expect(config?.url).toBe(
      "/organization/integrations/migrate/beehiiv/preview"
    );
  });
});
