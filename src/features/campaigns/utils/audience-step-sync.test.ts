import { describe, expect, it } from "vitest";

import { ALL_CONTACTS_SELECTION_ID } from "./audience";
import {
  buildAudiencePayload,
  splitAudienceSelection,
} from "./audience-step-sync";

const segments = [{ id: "seg", name: "S", count: 1, starred: false }];
const lists = [{ id: "list", name: "L", count: 1, starred: false }];

describe("splitAudienceSelection", () => {
  it("treats list ids as segment ids and keeps real contacts as profiles", () => {
    const split = splitAudienceSelection(
      ["seg", "list", "p1", "tag:vip"],
      segments,
      lists
    );
    expect(split).toEqual({
      all: false,
      segmentIds: ["seg", "list"],
      profileIds: ["p1"],
      tagNames: ["vip"],
    });
  });

  it("short-circuits for Everyone", () => {
    expect(
      splitAudienceSelection([ALL_CONTACTS_SELECTION_ID], segments, lists)
    ).toMatchObject({ all: true, segmentIds: [], profileIds: [] });
  });
});

describe("buildAudiencePayload", () => {
  const split = {
    all: false,
    segmentIds: ["seg"],
    profileIds: ["p1"],
    tagNames: [],
  };

  it("merges tag profile ids without duplicates", () => {
    expect(buildAudiencePayload(split, ["p1", "p2"], false).profileIds).toEqual(
      ["p1", "p2"]
    );
  });

  it("always sends excludeInternal, even when false", () => {
    expect(buildAudiencePayload(split, [], false)).toHaveProperty(
      "excludeInternal",
      false
    );
  });

  it("sets all only for Everyone", () => {
    expect(buildAudiencePayload(split, [], true)).not.toHaveProperty("all");
    expect(
      buildAudiencePayload({ ...split, all: true }, [], true)
    ).toHaveProperty("all", true);
  });
});
