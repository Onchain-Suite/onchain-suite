import { describe, expect, it } from "vitest";

import { toBuilderContactFields } from "./builder-contact-fields";
import type { AudienceContactFieldDefinition } from "@/audience";

const def = (
  patch: Partial<AudienceContactFieldDefinition>
): AudienceContactFieldDefinition => ({
  id: "f1",
  key: "points",
  label: "Points",
  type: "number",
  options: [],
  defaultValue: null,
  description: null,
  showInTable: false,
  position: 0,
  createdAt: "",
  updatedAt: "",
  ...patch,
});

describe("toBuilderContactFields", () => {
  it("keeps null as null (route missing), distinct from an empty list", () => {
    expect(toBuilderContactFields(null)).toBeNull();
    expect(toBuilderContactFields([])).toEqual([]);
  });

  it("maps enum options to value/label and falls back to the key", () => {
    expect(
      toBuilderContactFields([
        def({ key: "tier", label: " ", type: "enum", options: ["gold", " "] }),
      ])
    ).toEqual([
      {
        key: "tier",
        label: "tier",
        type: "enum",
        options: [{ value: "gold", label: "gold" }],
      },
    ]);
  });
});
