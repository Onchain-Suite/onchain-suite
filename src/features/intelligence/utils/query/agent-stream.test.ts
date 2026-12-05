import { describe, expect, it } from "vitest";

import {
  collectObjectCandidates,
  extractAnswerToken,
  extractConversationId,
  getFallbackReasoningActivity,
  isAbortError,
  sanitizeAgentText,
  toolSources,
  toStreamActivityEntry,
  toStreamFinalResponse,
  toStreamStep,
} from "./agent-stream";

describe("collectObjectCandidates", () => {
  it("walks nested envelope keys breadth-first and survives cycles", () => {
    const inner: Record<string, unknown> = { toolName: "wallet_balances" };
    const payload: Record<string, unknown> = { data: { result: inner } };
    inner.data = payload;
    const out = collectObjectCandidates(payload);
    expect(out).toHaveLength(3);
    expect(out[2]).toBe(inner);
  });

  it("returns [] for non-objects", () => {
    expect(collectObjectCandidates("x")).toEqual([]);
  });
});

describe("sanitizeAgentText", () => {
  it("strips provider branding", () => {
    expect(sanitizeAgentText("Alchemy agent started")).toBe(
      "on-chain agent started"
    );
    expect(sanitizeAgentText("GoldRush MCP is not configured")).toBe(
      "is not configured"
    );
    expect(sanitizeAgentText("Calling Alchemy now")).toBe("Calling now");
  });
});

describe("toolSources", () => {
  it("maps tool names to source chips and ignores unknowns", () => {
    expect(toolSources("wallet_balances")).toEqual(["On-chain"]);
    expect(toolSources("run_intelligence_sql")).toEqual(["Product data"]);
    expect(toolSources("Create_Campaign")).toEqual(["Automation"]);
    expect(toolSources("mystery")).toBeUndefined();
    expect(toolSources()).toBeUndefined();
  });
});

describe("toStreamActivityEntry", () => {
  it("renders a tool_call_started event with its source chip", () => {
    expect(
      toStreamActivityEntry({
        type: "tool_call_started",
        data: { toolName: "wallet_balances" },
      })
    ).toEqual({
      label: "Tool running",
      detail: "wallet_balances",
      tone: "default",
      kind: "tool",
      sources: ["On-chain"],
    });
  });

  it("sanitizes the started message", () => {
    const entry = toStreamActivityEntry({
      type: "started",
      data: { conversationId: "c1", message: "Alchemy agent started" },
    });
    expect(entry.label).toBe("Thought process");
    expect(entry.detail).toBe("on-chain agent started");
  });

  it("falls back to a prettified label for unknown event types", () => {
    const entry = toStreamActivityEntry({ type: "custom_thing" });
    expect(entry.label).toBe("Custom Thing");
    expect(entry.kind).toBe("update");
  });

  it("marks errors with the error tone", () => {
    expect(toStreamActivityEntry({ type: "error" }).tone).toBe("error");
  });
});

describe("extractAnswerToken", () => {
  it("keeps whitespace-only tokens", () => {
    expect(
      extractAnswerToken({ type: "answer_token", data: { token: " " } })
    ).toBe(" ");
  });

  it("accepts a raw string payload and alternate keys", () => {
    expect(extractAnswerToken({ type: "answer_token", data: "Top" })).toBe(
      "Top"
    );
    expect(
      extractAnswerToken({ type: "answer_token", data: { delta: "ab" } })
    ).toBe("ab");
  });

  it("returns null for other event types or empty data", () => {
    expect(extractAnswerToken({ type: "final", data: "x" })).toBeNull();
    expect(extractAnswerToken({ type: "answer_token", data: {} })).toBeNull();
  });
});

describe("toStreamStep", () => {
  it("only maps tool and decision events with something to show", () => {
    expect(
      toStreamStep({
        type: "tool_call_result",
        data: { toolName: "t", summary: "done" },
      })
    ).toEqual({ toolName: "t", title: "t", description: "done" });
    expect(toStreamStep({ type: "started", data: { name: "x" } })).toBeNull();
    expect(toStreamStep({ type: "decision", data: {} })).toBeNull();
  });
});

describe("toStreamFinalResponse", () => {
  it("finds the response candidate and attaches collected steps", () => {
    const steps = [{ toolName: "t" }];
    const res = toStreamFinalResponse(
      { type: "final", data: { data: { answer: "hi", status: "answered" } } },
      steps
    );
    expect(res?.answer).toBe("hi");
    expect(res?.steps).toBe(steps);
  });

  it("keeps steps the response already has and returns null without a candidate", () => {
    const own = [{ toolName: "own" }];
    const res = toStreamFinalResponse(
      { type: "final", data: { answer: "a", steps: own } },
      [{ toolName: "other" }]
    );
    expect(res?.steps).toBe(own);
    expect(
      toStreamFinalResponse({ type: "final", data: { x: 1 } }, [])
    ).toBeNull();
  });
});

describe("small helpers", () => {
  it("extracts a conversation id from nested payloads", () => {
    expect(extractConversationId({ data: { conversationId: " c9 " } })).toBe(
      "c9"
    );
  });

  it("detects AbortError only", () => {
    const abort = new Error("x");
    abort.name = "AbortError";
    expect(isAbortError(abort)).toBe(true);
    expect(isAbortError(new Error("x"))).toBe(false);
    expect(isAbortError("AbortError")).toBe(false);
  });

  it("builds the fallback reasoning timeline, truncating long prompts", () => {
    const long = "x".repeat(100);
    const [first, , last] = getFallbackReasoningActivity(false, long);
    expect(first.detail).toContain(`${"x".repeat(72)}…`);
    expect(last.label).toBe("Writing your answer");
    const recovered = getFallbackReasoningActivity(true);
    expect(recovered[2].label).toBe("Almost there");
    expect(recovered[0].detail).toContain("your question");
  });
});
