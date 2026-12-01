import { beforeEach, describe, expect, it, vi } from "vitest";

import type * as LibUtils from "@/lib/utils";

import {
  ContactFieldsError,
  contactFieldsService,
} from "./contact-fields.service";

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({ apiClient: api }));
vi.mock("@/lib/utils", async (orig) => ({
  ...(await orig<typeof LibUtils>()),
  getSelectedOrganizationId: () => "org_1",
}));

const field = (id: string, position: number) => ({
  id,
  key: id,
  label: id,
  type: "text",
  options: [],
  defaultValue: null,
  description: null,
  showInTable: true,
  position,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
});

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset();
});

describe("contactFieldsService.list", () => {
  it("unwraps the envelope and sorts by position", async () => {
    api.get.mockResolvedValue({
      data: { success: true, data: { fields: [field("b", 1), field("a", 0)] } },
    });
    const fields = await contactFieldsService.list();
    expect(fields?.map((f) => f.id)).toEqual(["a", "b"]);
    expect(api.get.mock.calls[0][1].headers["x-org-id"]).toBe("org_1");
  });

  it("resolves null on a 404 (backend without the feature)", async () => {
    api.get.mockRejectedValue({ response: { status: 404, data: {} } });
    await expect(contactFieldsService.list()).resolves.toBeNull();
  });

  it("throws a typed error on anything else", async () => {
    api.get.mockRejectedValue({ response: { status: 500, data: {} } });
    await expect(contactFieldsService.list()).rejects.toBeInstanceOf(
      ContactFieldsError
    );
  });
});

describe("contactFieldsService writes", () => {
  it("keeps the conflict count on a refused type change", async () => {
    api.patch.mockRejectedValue({
      response: {
        status: 409,
        data: { code: "FIELD_TYPE_CHANGE_CONFLICT", count: 4 },
      },
    });
    const err = await contactFieldsService
      .update("f1", { type: "number" })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ContactFieldsError);
    expect((err as ContactFieldsError).info.count).toBe(4);
  });

  it("sends a contact's values and reads the answer", async () => {
    api.patch.mockResolvedValue({
      data: { data: { fields: { points: 5 }, changed: ["points", 7] } },
    });
    const res = await contactFieldsService.updateProfileFields("c 1", {
      points: 5,
    });
    expect(api.patch.mock.calls[0][0]).toBe("/audience/profiles/c%201/fields");
    expect(api.patch.mock.calls[0][1]).toEqual({ fields: { points: 5 } });
    expect(res).toEqual({ fields: { points: 5 }, changed: ["points"] });
  });

  it("reorders with every id", async () => {
    api.put.mockResolvedValue({ data: { fields: [field("a", 0)] } });
    await contactFieldsService.reorder(["a"]);
    expect(api.put.mock.calls[0].slice(0, 2)).toEqual([
      "/contact-fields/order",
      { ids: ["a"] },
    ]);
  });
});
