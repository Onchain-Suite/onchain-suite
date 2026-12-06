import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { inboxKeys, inboxQueries } from "./inbox.queries";

const svc = vi.hoisted(() => ({
  listThreads: vi.fn(),
  getUnreadCount: vi.fn(),
  getThread: vi.fn(),
}));
vi.mock("./inbox.service", () => ({ inboxService: svc }));

const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

beforeEach(() => vi.resetAllMocks());

describe("inboxKeys", () => {
  it("keeps the exact shapes the inline literals had", () => {
    const params = { folder: "INBOX" as const, q: "x" };
    expect(inboxKeys.threads(params)).toEqual(["inbox", "threads", params]);
    expect(inboxKeys.unreadCount()).toEqual(["inbox", "unread-count"]);
    expect(inboxKeys.thread("t1")).toEqual(["inbox", "thread", "t1"]);
    expect(inboxKeys.thread(null)).toEqual(["inbox", "thread", null]);
    expect(inboxKeys.threadsAll()).toEqual(["inbox", "threads"]);
    expect(inboxKeys.threadAll()).toEqual(["inbox", "thread"]);
  });

  it("invalidation prefixes are prefixes of the keys they refresh", () => {
    expect(inboxKeys.threads({}).slice(0, 2)).toEqual(inboxKeys.threadsAll());
    expect(inboxKeys.thread("t").slice(0, 2)).toEqual(inboxKeys.threadAll());
  });

  it("the thread-detail prefix does not match the list", () => {
    expect(inboxKeys.threads({}).slice(0, 2)).not.toEqual(
      inboxKeys.threadAll()
    );
  });
});

describe("inboxQueries", () => {
  it("queryKey equals the factory key and never refetches on focus", () => {
    const o = inboxQueries.threads({ starred: true });
    expect(o.queryKey).toEqual(inboxKeys.threads({ starred: true }));
    expect(o.refetchOnWindowFocus).toBe(false);
    expect(o.retry).toBe(false);
  });

  it("lists page 1 with 100 rows on top of the key params", async () => {
    svc.listThreads.mockResolvedValue({ items: [] });
    await client().fetchQuery(
      inboxQueries.threads({ folder: "INBOX", q: "a" })
    );
    expect(svc.listThreads).toHaveBeenCalledWith({
      folder: "INBOX",
      q: "a",
      page: 1,
      limit: 100,
    });
  });

  it("thread resolves null without a request when nothing is selected", async () => {
    await expect(
      client().fetchQuery(inboxQueries.thread(null))
    ).resolves.toBeNull();
    expect(svc.getThread).not.toHaveBeenCalled();
  });

  it("thread fetches the selected id", async () => {
    svc.getThread.mockResolvedValue({ id: "t1" });
    await client().fetchQuery(inboxQueries.thread("t1"));
    expect(svc.getThread).toHaveBeenCalledWith("t1");
  });

  it("propagates a service rejection", async () => {
    svc.getUnreadCount.mockRejectedValue(new Error("x"));
    await expect(
      client().fetchQuery(inboxQueries.unreadCount())
    ).rejects.toThrow("x");
  });
});
