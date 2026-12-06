import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { auditKeys, auditQueries } from "./audit.queries";

const { service } = vi.hoisted(() => ({ service: { list: vi.fn() } }));
vi.mock("./audit.service", () => ({ auditService: service }));

beforeEach(() => service.list.mockReset());

describe("audit queries", () => {
  it("keeps the old key shape: area or 'all'", () => {
    expect(auditKeys.list(null)).toEqual(["organization", "audit", "all"]);
    expect(auditKeys.list("billing")).toEqual([
      "organization",
      "audit",
      "billing",
    ]);
    expect(auditQueries.list("billing").queryKey).toEqual(
      auditKeys.list("billing")
    );
  });

  it("every area key sits under the audit prefix", () => {
    expect(auditKeys.list("x").slice(0, 2)).toEqual(auditKeys.all);
  });

  it("first page sends the area and no cursor, then follows nextCursor", async () => {
    service.list
      .mockResolvedValueOnce({ items: [], nextCursor: "c2", areas: [] })
      .mockResolvedValueOnce({ items: [], nextCursor: null, areas: [] });
    const qc = new QueryClient();
    const opts = auditQueries.list("billing");
    await qc.fetchInfiniteQuery({ ...opts, pages: 2 });
    expect(service.list).toHaveBeenNthCalledWith(1, {
      area: "billing",
      cursor: undefined,
    });
    expect(service.list).toHaveBeenNthCalledWith(2, {
      area: "billing",
      cursor: "c2",
    });
  });

  it("'all' sends no area, and a rejection propagates", async () => {
    service.list.mockRejectedValueOnce(new Error("403"));
    await expect(
      new QueryClient().fetchInfiniteQuery(auditQueries.list(null))
    ).rejects.toThrow("403");
    expect(service.list).toHaveBeenCalledWith({
      area: undefined,
      cursor: undefined,
    });
  });
});
