import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { acuityService } from "./acuity.service";

const requestSpy = vi.spyOn(apiClient, "request");
const ok = (data: unknown) => ({ data: { success: true, data } });
const lastCall = () => requestSpy.mock.calls.at(-1)?.[0];

afterEach(() => requestSpy.mockReset());

describe("acuityService", () => {
  it("reads the status with the org header and unwraps the envelope", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({ connected: true, webhooksState: "active", deliveries: 3 })
    );
    await expect(
      acuityService.status(undefined, "org_1")
    ).resolves.toMatchObject({
      connected: true,
      webhooksState: "active",
      deliveries: 3,
    });
    expect(lastCall()).toMatchObject({
      method: "GET",
      url: "/organization/integrations/acuity/status",
      headers: expect.objectContaining({ "x-org-id": "org_1" }),
    });
  });

  it("connects with the User ID and key in the body", async () => {
    requestSpy.mockResolvedValueOnce(ok({ connected: true }));
    await acuityService.connect({ userId: "1", apiKey: "secret-key" }, "o");
    expect(lastCall()).toMatchObject({
      method: "POST",
      url: "/organization/integrations/acuity/connect",
      data: { userId: "1", apiKey: "secret-key" },
    });
  });

  it("saves the default and an appointment type at their own URLs", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({ listId: null, tags: ["acuity"], consentMode: null })
    );
    await expect(
      acuityService.saveDefault({ listId: null, tags: ["acuity"] }, "o")
    ).resolves.toEqual({ listId: null, tags: ["acuity"], consentMode: null });
    expect(lastCall()).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/acuity/routing",
    });

    requestSpy.mockResolvedValueOnce(
      ok({
        appointmentTypeId: "42",
        listId: null,
        tags: [],
        consentMode: "every_submission",
      })
    );
    await acuityService.saveAppointmentType(
      "42",
      { listId: null, tags: [], consentMode: "every_submission" },
      "o"
    );
    expect(lastCall()).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/acuity/appointment-types/42",
      data: { consentMode: "every_submission" },
    });
  });

  it("returns what a disconnect could not remove", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({ ok: true, webhooksRemoved: 1, webhooksNotRemoved: ["12"] })
    );
    await expect(acuityService.disconnect("o")).resolves.toEqual({
      ok: true,
      webhooksRemoved: 1,
      webhooksNotRemoved: ["12"],
    });
    expect(lastCall()).toMatchObject({
      method: "DELETE",
      url: "/organization/integrations/acuity",
    });
  });
});
