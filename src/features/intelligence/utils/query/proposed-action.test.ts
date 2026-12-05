import { describe, expect, it } from "vitest";

import { toProposedAction } from "./proposed-action";
import type { IntelligenceAgentStructuredResult } from "@/features/intelligence/intelligence.service";

const result = (
  overrides: Partial<IntelligenceAgentStructuredResult>
): IntelligenceAgentStructuredResult =>
  ({
    kind: "proposed_action",
    rows: [],
    ...overrides,
  }) as IntelligenceAgentStructuredResult;

describe("toProposedAction", () => {
  it("reads tool, summary and args from the single proposal row", () => {
    const action = toProposedAction(
      result({
        rows: [{ tool: "create_campaign", summary: "Send it", args: { a: 1 } }],
      })
    );
    expect(action).toEqual({
      proposed: true,
      tool: "create_campaign",
      summary: "Send it",
      args: { a: 1 },
    });
  });

  it("falls back to the envelope tool name and a default summary", () => {
    const action = toProposedAction(
      result({ rows: [], toolName: "apply_play" } as never)
    );
    expect(action?.tool).toBe("apply_play");
    expect(action?.summary).toBe("The assistant wants to take an action.");
    expect(action?.args).toEqual({});
  });

  it("is null for other kinds and for a proposal without a tool", () => {
    expect(toProposedAction(result({ kind: "token_holders" }))).toBeNull();
    expect(toProposedAction(result({ rows: [{}] }))).toBeNull();
  });
});
