import { beforeEach, describe, expect, it, vi } from "vitest";

import type * as LibUtils from "@/lib/utils";

import {
  CONTRACT_INDEX_DELETE_TIMEOUT_MS,
  contractIndexService,
} from "./contract-index.service";

const api = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock("@/lib/api-client", () => ({ apiClient: api }));
vi.mock("@/lib/utils", async (orig) => ({
  ...(await orig<typeof LibUtils>()),
  getSelectedOrganizationId: () => "org_1",
}));

beforeEach(() => api.request.mockReset());

describe("contractIndexService.remove", () => {
  it("DELETEs the index with a bounded timeout and unwraps the envelope", async () => {
    api.request.mockResolvedValue({
      data: {
        success: true,
        data: { deleted: true, eventsDeleted: 12, pending: false },
      },
    });

    await expect(contractIndexService.remove("idx/1")).resolves.toEqual({
      deleted: true,
      eventsDeleted: 12,
      pending: false,
    });

    const [[config]] = api.request.mock.calls;
    expect(config).toMatchObject({
      method: "DELETE",
      url: "/contracts/indexes/idx%2F1",
      timeout: CONTRACT_INDEX_DELETE_TIMEOUT_MS,
    });
    expect(config.headers["x-org-id"]).toBe("org_1");
  });

  it("keeps the status and code of a refusal", async () => {
    api.request.mockRejectedValueOnce({
      message: "Request failed",
      response: {
        status: 404,
        data: {
          success: false,
          error: { code: "NOT_FOUND", message: "Contract index not found" },
        },
      },
    });

    await expect(contractIndexService.remove("gone")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Contract index not found",
    });
  });
});
