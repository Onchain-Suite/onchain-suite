import { describe, expect, it } from "vitest";

import {
  extractData,
  parseProvisionResult,
  toArray,
  toDomainRecords,
} from "./sender-identities-normalize";

describe("extractData", () => {
  it("unwraps the { data } envelope and passes bare payloads through", () => {
    expect(extractData({ success: true, data: [1] })).toEqual([1]);
    expect(extractData([1, 2])).toEqual([1, 2]);
    expect(extractData(null)).toBeNull();
  });
});

describe("toArray", () => {
  it("accepts arrays, items and nested data lists", () => {
    expect(toArray([1])).toEqual([1]);
    expect(toArray({ data: [2] })).toEqual([2]);
    expect(toArray({ data: { items: [3] } })).toEqual([3]);
    expect(toArray({ data: { data: [4] } })).toEqual([4]);
  });

  it("returns an empty list for malformed payloads", () => {
    expect(toArray(undefined)).toEqual([]);
    expect(toArray("nope")).toEqual([]);
    expect(toArray({ data: { items: "x" } })).toEqual([]);
  });
});

describe("toDomainRecords", () => {
  it("drops non-object rows", () => {
    expect(toDomainRecords([{ id: "d1" }, "x", null, 3])).toEqual([
      { id: "d1" },
    ]);
  });
});

describe("parseProvisionResult", () => {
  it("shapes a well-formed payload", () => {
    expect(
      parseProvisionResult({
        domain: "acme.com",
        providers: [
          {
            provider: "ses",
            status: "authenticating",
            records: [{ host: "h", type: "TXT", value: "v", valid: true }],
          },
          { provider: "acs", status: "skipped", reason: "not configured" },
        ],
      })
    ).toEqual({
      domain: "acme.com",
      providers: [
        {
          provider: "ses",
          status: "authenticating",
          records: [{ host: "h", type: "TXT", value: "v", valid: true }],
          reason: undefined,
        },
        {
          provider: "acs",
          status: "skipped",
          records: [],
          reason: "not configured",
        },
      ],
    });
  });

  it("falls back to empty values for malformed payloads", () => {
    for (const bad of [null, undefined, "x", 5, [], { providers: "x" }]) {
      expect(parseProvisionResult(bad)).toEqual({ domain: "", providers: [] });
    }
  });

  it("coerces mistyped record and provider fields", () => {
    expect(
      parseProvisionResult({
        domain: 7,
        providers: [
          "junk",
          {
            provider: 1,
            status: null,
            records: [{ host: 1, type: {}, value: [], valid: "yes" }, "bad"],
            reason: 3,
          },
        ],
      })
    ).toEqual({
      domain: "",
      providers: [
        {
          provider: "",
          status: "",
          records: [{ host: "", type: "", value: "", valid: undefined }],
          reason: undefined,
        },
      ],
    });
  });
});
