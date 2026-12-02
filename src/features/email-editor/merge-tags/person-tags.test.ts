import { describe, expect, it } from "vitest";

import { resolveSampleTags } from "./merge-tags";
import { personMergeTag, resolvePersonSampleTags } from "./person-tags";

describe("personMergeTag", () => {
  it("builds person.<key> with the field label and a blank default", () => {
    expect(personMergeTag("points", "Points")).toEqual({
      label: "Points",
      key: "person.points",
      token: "person.points | default: ''",
    });
  });

  it("falls back to the tag path as the label", () => {
    expect(personMergeTag("rank")?.label).toBe("person.rank");
  });

  it("refuses person.email and keys the backend would not accept", () => {
    expect(personMergeTag("email")).toBeUndefined();
    expect(personMergeTag("Bad Key")).toBeUndefined();
    expect(personMergeTag("1st")).toBeUndefined();
    expect(personMergeTag("")).toBeUndefined();
  });
});

describe("resolvePersonSampleTags", () => {
  it("shows a typed or inserted tag as a sample in the preview", () => {
    expect(resolvePersonSampleTags("You have {{ person.points }} pts")).toBe(
      "You have [points] pts"
    );
    expect(
      resolvePersonSampleTags('Rank: {{person.rank | default: "new"}}')
    ).toBe("Rank: [rank]");
    expect(
      resolvePersonSampleTags("{{ person.points | default:'a few' }}")
    ).toBe("[points]");
  });

  it("leaves person.email and other tags alone", () => {
    expect(resolvePersonSampleTags("{{ person.email }}")).toBe(
      "{{ person.email }}"
    );
    expect(resolvePersonSampleTags("{{ first_name }}")).toBe(
      "{{ first_name }}"
    );
  });

  it("runs as part of the canvas sample resolver", () => {
    expect(
      resolveSampleTags(
        'Hi {{ first_name }}, {{ person.points | default: "" }}'
      )
    ).toBe("Hi Alex, [points]");
  });
});
