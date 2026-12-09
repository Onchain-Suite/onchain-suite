import { beforeEach, describe, expect, it, vi } from "vitest";

import { emailLogKeys, emailLogQueries } from "./emails.queries";
import { DeveloperApiError } from "@/integrations";

const list = vi.hoisted(() => vi.fn());
const get = vi.hoisted(() => vi.fn());
vi.mock("./emails.service", () => ({ emailsService: { list, get } }));
vi.mock("@/integrations", () => ({
  DeveloperApiError: class extends Error {
    status: number;
    constructor(status: number) {
      super("x");
      this.status = status;
    }
  },
}));

type ErrorWithStatus = new (status: number) => Error;
const ErrCtor = DeveloperApiError as unknown as ErrorWithStatus;
const call = (o: { queryFn?: unknown }, ctx: object) =>
  (o.queryFn as (c: object) => Promise<unknown>).call(o, ctx);
const { signal } = new AbortController();

beforeEach(() => {
  list.mockReset();
  get.mockReset();
});

describe("emailLogKeys", () => {
  it("keeps the old shapes", () => {
    expect(emailLogKeys.all("o")).toEqual(["emails-api", "log", "o"]);
    expect(emailLogKeys.list("o", { status: "sent" })).toEqual([
      "emails-api",
      "log",
      "o",
      "list",
      { status: "sent" },
    ]);
    expect(emailLogKeys.detail("o", "e1")).toEqual([
      "emails-api",
      "log",
      "o",
      "detail",
      "e1",
    ]);
  });

  it("all() is a prefix of list and detail keys", () => {
    const prefix = emailLogKeys.all("o");
    for (const key of [
      emailLogKeys.list("o", {}),
      emailLogKeys.detail("o", "e"),
    ]) {
      expect(key.slice(0, prefix.length)).toEqual([...prefix]);
    }
    expect(emailLogKeys.list("p", {}).slice(0, 3)).not.toEqual([...prefix]);
  });
});

describe("emailLogQueries", () => {
  it("queryKey equals the factory key", () => {
    expect(emailLogQueries.list("o", {}).queryKey).toEqual(
      emailLogKeys.list("o", {})
    );
    expect(emailLogQueries.detail("o", "e").queryKey).toEqual(
      emailLogKeys.detail("o", "e")
    );
  });

  it("is disabled without an org or id", () => {
    expect(emailLogQueries.list(null, {}).enabled).toBe(false);
    expect(emailLogQueries.detail("o", null).enabled).toBe(false);
    expect(emailLogQueries.detail(null, "e").enabled).toBe(false);
    expect(emailLogQueries.detail("o", "e").enabled).toBe(true);
  });

  it("calls the service with the right args", async () => {
    list.mockResolvedValue({ data: [] });
    await call(emailLogQueries.list("o", { status: "sent" }), {
      pageParam: "c1",
      signal,
    });
    expect(list).toHaveBeenCalledWith({ status: "sent" }, "c1", "o", signal);
    await call(emailLogQueries.detail("o", "e1"), { signal });
    expect(get).toHaveBeenCalledWith("e1", "o", signal);
  });

  it("propagates a service rejection", async () => {
    get.mockRejectedValue(new Error("down"));
    await expect(
      call(emailLogQueries.detail("o", "e1"), { signal })
    ).rejects.toThrow("down");
  });

  it("does not retry a refused request", () => {
    const retry = emailLogQueries.detail("o", "e").retry as (
      n: number,
      e: unknown
    ) => boolean;
    expect(retry(0, new ErrCtor(404))).toBe(false);
    expect(retry(0, new Error("net"))).toBe(true);
    expect(retry(1, new Error("net"))).toBe(false);
  });
});
