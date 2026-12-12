import { describe, expect, it } from "vitest";

import type { DescribeAutomationResponse } from "../contracts";
import { aiTemplate } from "./ai-template";

const described = (over: Partial<DescribeAutomationResponse>) =>
  ({
    name: "N",
    description: "D",
    steps: [],
    ...over,
  }) as DescribeAutomationResponse;

describe("aiTemplate", () => {
  it("carries the name, description and steps", () => {
    const steps = [{ type: "wait" }] as never;
    const t = aiTemplate(described({ steps }));
    expect(t).toMatchObject({
      name: "N",
      description: "D",
      id: "ai-described",
    });
    expect(t.steps).toBe(steps);
  });

  it("names an unnamed Loop and keeps a missing description empty", () => {
    const t = aiTemplate(
      described({ name: "", description: undefined as never })
    );
    expect(t.name).toBe("Untitled Loop");
    expect(t.description).toBe("");
  });
});
