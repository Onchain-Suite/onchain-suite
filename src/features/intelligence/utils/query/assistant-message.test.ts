import { describe, expect, it } from "vitest";

import {
  buildAssistantMessage,
  toAssistantToolSteps,
} from "./assistant-message";
import type { IntelligenceAgentQueryResponse } from "@/features/intelligence/intelligence.service";

const response = (
  patch: Partial<IntelligenceAgentQueryResponse>
): IntelligenceAgentQueryResponse =>
  patch as unknown as IntelligenceAgentQueryResponse;

describe("buildAssistantMessage", () => {
  it("builds a question message for a clarification", () => {
    const message = buildAssistantMessage(
      response({ status: "needs_clarification", question: "Which chain?" })
    );
    expect(message).toMatchObject({
      kind: "question",
      content: "Which chain?",
      queryReady: false,
      structuredResult: null,
    });
  });

  it("builds an answer message and flags a stored query", () => {
    const message = buildAssistantMessage(
      response({ status: "answered", answer: "42 holders", queryId: "q1" })
    );
    expect(message).toMatchObject({
      kind: "answer",
      content: "42 holders",
      queryReady: true,
      queryId: "q1",
    });
  });

  it("returns null when the response has nothing to show", () => {
    expect(
      buildAssistantMessage(response({ status: "answered", answer: "  " }))
    ).toBeNull();
    expect(
      buildAssistantMessage(response({ status: "needs_clarification" }))
    ).toBeNull();
  });
});

describe("toAssistantToolSteps", () => {
  it("drops empty steps and caps at four", () => {
    const steps = toAssistantToolSteps([
      {},
      ...Array.from({ length: 6 }, (_, i) => ({ title: `t${i}` })),
    ]);
    expect(steps).toHaveLength(4);
    expect(steps?.[0]?.title).toBe("t0");
  });

  it("passes undefined through", () => {
    expect(toAssistantToolSteps(undefined)).toBeUndefined();
  });
});
