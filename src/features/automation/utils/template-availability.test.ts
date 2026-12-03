import { describe, expect, it } from "vitest";

import {
  templateNeedsLatestBackend,
  templatesForBackend,
} from "./template-availability";
import { protocolTemplates } from "@/features/automation/data/protocol-templates";

const ids = (list: { id: string }[]) => list.map((t) => t.id);

describe("templatesForBackend", () => {
  it("hides Activation nudges on an older backend, which cannot wake its waits", () => {
    const offered = templatesForBackend(protocolTemplates, false);
    expect(ids(offered)).not.toContain("passport-activation");
    expect(offered.some(templateNeedsLatestBackend)).toBe(false);
    // Every other template is still offered.
    expect(offered).toHaveLength(protocolTemplates.length - 1);
  });

  it("offers every template on a v2.5 backend", () => {
    const offered = templatesForBackend(protocolTemplates, true);
    expect(ids(offered)).toContain("passport-activation");
    expect(offered).toHaveLength(protocolTemplates.length);
  });
});

describe("templateNeedsLatestBackend", () => {
  it("finds a wait for an event, even inside a branch path", () => {
    const [base] = protocolTemplates;
    expect(
      templateNeedsLatestBackend({
        ...base,
        steps: [
          {
            kind: "branch",
            condition: "x",
            yes: [
              {
                kind: "wait_for",
                event: "passport_completed",
                days: 1,
                timeout: [],
              },
            ],
            no: [],
          },
        ],
      })
    ).toBe(true);
    expect(
      templateNeedsLatestBackend({
        ...base,
        steps: [{ kind: "wait", duration: "1 day" }],
      })
    ).toBe(false);
  });
});
