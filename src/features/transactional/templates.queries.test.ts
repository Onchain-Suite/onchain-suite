import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  retryUnlessRefused,
  templateKeys,
  templateQueries,
} from "./templates.queries";
import { DeveloperApiError } from "@/integrations";

const svc = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  versions: vi.fn(),
  validate: vi.fn(),
}));
vi.mock("./templates.service", () => ({ templatesService: svc }));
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
  for (const f of Object.values(svc)) f.mockReset();
});

describe("templateKeys", () => {
  it("keeps the old shapes", () => {
    expect(templateKeys.all("o")).toEqual(["emails-api", "templates", "o"]);
    expect(templateKeys.list("o", "q")).toEqual([
      "emails-api",
      "templates",
      "o",
      "list",
      { q: "q" },
    ]);
    expect(templateKeys.detail("o", "a")).toEqual([
      "emails-api",
      "templates",
      "o",
      "detail",
      "a",
    ]);
    expect(templateKeys.versions("o", "a")).toEqual([
      "emails-api",
      "templates",
      "o",
      "versions",
      "a",
    ]);
    expect(templateKeys.render("o", "a", "r", 2, { x: "1" })).toEqual([
      "emails-api",
      "templates",
      "o",
      "render",
      "a",
      { revision: "r", version: 2, variables: { x: "1" } },
    ]);
  });

  it("lists() is a prefix of every search, and of nothing else", () => {
    const prefix = templateKeys.lists("o");
    expect(prefix).toEqual(["emails-api", "templates", "o", "list"]);
    expect(templateKeys.list("o", "").slice(0, 4)).toEqual([...prefix]);
    expect(templateKeys.list("o", "welcome").slice(0, 4)).toEqual([...prefix]);
    expect(templateKeys.detail("o", "a").slice(0, 4)).not.toEqual([...prefix]);
    expect(templateKeys.list("p", "").slice(0, 4)).not.toEqual([...prefix]);
  });
});

describe("templateQueries", () => {
  it("queryKey equals the factory key", () => {
    expect(templateQueries.list("o", "q").queryKey).toEqual(
      templateKeys.list("o", "q")
    );
    expect(templateQueries.detail("o", "a").queryKey).toEqual(
      templateKeys.detail("o", "a")
    );
    expect(templateQueries.versions("o", "a").queryKey).toEqual(
      templateKeys.versions("o", "a")
    );
    const args = {
      idOrAlias: "a",
      revision: "r",
      version: null,
      variables: {},
    };
    expect(templateQueries.render("o", args).queryKey).toEqual(
      templateKeys.render("o", "a", "r", null, {})
    );
  });

  it("is disabled without an org or template", () => {
    expect(templateQueries.list(null, "").enabled).toBe(false);
    expect(templateQueries.detail("o", null).enabled).toBe(false);
    expect(templateQueries.versions(null, "a").enabled).toBe(false);
    const args = {
      idOrAlias: null,
      revision: "",
      version: null,
      variables: {},
    };
    expect(templateQueries.render("o", args).enabled).toBe(false);
  });

  it("calls the service with the right args", async () => {
    await call(templateQueries.list("o", "q"), { pageParam: null, signal });
    expect(svc.list).toHaveBeenCalledWith("q", null, "o", signal);
    await call(templateQueries.detail("o", "a"), { signal });
    expect(svc.get).toHaveBeenCalledWith("a", "o", signal);
    await call(templateQueries.versions("o", "a"), { signal });
    expect(svc.versions).toHaveBeenCalledWith("a", "o", signal);
    await call(
      templateQueries.render("o", {
        idOrAlias: "a",
        revision: "r",
        version: 3,
        variables: { n: "x" },
      }),
      { signal }
    );
    expect(svc.validate).toHaveBeenCalledWith(
      "a",
      { variables: { n: "x" }, version: 3 },
      "o",
      signal
    );
    await call(
      templateQueries.render("o", {
        idOrAlias: "a",
        revision: "r",
        version: null,
        variables: {},
      }),
      { signal }
    );
    expect(svc.validate).toHaveBeenLastCalledWith(
      "a",
      { variables: {} },
      "o",
      signal
    );
  });

  it("propagates a service rejection", async () => {
    svc.get.mockRejectedValue(new Error("gone"));
    await expect(
      call(templateQueries.detail("o", "a"), { signal })
    ).rejects.toThrow("gone");
  });

  it("does not retry 401, 403 or 404, retries other errors once", () => {
    for (const status of [401, 403, 404])
      expect(retryUnlessRefused(0, new ErrCtor(status))).toBe(false);
    expect(retryUnlessRefused(0, new ErrCtor(500))).toBe(true);
    expect(retryUnlessRefused(1, new Error("x"))).toBe(false);
  });
});
