import { describe, expect, it } from "vitest";

import {
  findMergeTag,
  needsFallback,
  personMergeTag,
  tagToken,
} from "./merge-tags";

describe("contact-field merge tags", () => {
  it("builds person.<key> with the field label", () => {
    expect(personMergeTag("points", "Points")).toEqual({
      key: "person.points",
      label: "Points",
      sample: "[Points]",
      group: "Contact field",
      fallback: "",
    });
  });

  it("refuses person.email and keys the backend would not accept", () => {
    expect(personMergeTag("email")).toBeUndefined();
    expect(personMergeTag("Bad Key")).toBeUndefined();
    expect(personMergeTag("")).toBeUndefined();
  });

  it("is found by key, so a typed or loaded tag becomes a chip", () => {
    expect(findMergeTag("person.points")?.group).toBe("Contact field");
    expect(findMergeTag("person.email")).toBeUndefined();
    expect(findMergeTag("name")?.group).toBe("Recipient");
  });

  it("always writes a default, like the other per-person tags", () => {
    expect(needsFallback("person.points")).toBe(true);
    expect(tagToken("person.points", "a few")).toBe(
      '{{ person.points | default: "a few" }}'
    );
    expect(tagToken("person.points")).toBe('{{ person.points | default: "" }}');
  });
});
