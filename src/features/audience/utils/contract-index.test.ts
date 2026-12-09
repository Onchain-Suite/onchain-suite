import { describe, expect, it } from "vitest";

import { indexesRefetchInterval } from "../contract-index.queries";
import type { ContractIndexView } from "../contracts";
import {
  createErrorMessage,
  eventsFromParsedAbi,
  progressPercent,
  readLookupError,
  readPastedAbi,
  typedSignature,
} from "./contract-index";

const apiError = (
  message: string,
  status: number,
  code?: string,
  details?: Record<string, unknown>
) =>
  Object.assign(new Error(message), {
    status,
    code,
    cause: { response: { data: { error: { code, message, details } } } },
  });

describe("readLookupError", () => {
  it("reads an unverified contract with the explorer reason", () => {
    expect(
      readLookupError(
        apiError("Not verified", 404, "ABI_NOT_FOUND", { explorer: "plan" })
      )
    ).toEqual({
      kind: "unverified",
      message: "Not verified",
      explorer: "plan",
    });
  });

  it("keeps a rate limit apart from unverified", () => {
    expect(
      readLookupError(apiError("slow", 429, "EXPLORER_RATE_LIMITED")).kind
    ).toBe("rate-limited");
  });

  it("reads bad input as invalid and anything else as failed", () => {
    expect(readLookupError(apiError("bad", 400, "ADDRESS_INVALID")).kind).toBe(
      "invalid"
    );
    expect(readLookupError(apiError("boom", 500)).kind).toBe("failed");
    expect(readLookupError(new Error("timeout of 30000ms exceeded"))).toEqual({
      kind: "failed",
      message: "The lookup took too long. Try again.",
    });
  });
});

describe("readPastedAbi", () => {
  const event = { type: "event", name: "Transfer", inputs: [] };

  it("accepts a JSON array and an artifact object", () => {
    expect(readPastedAbi(JSON.stringify([event]))).toEqual({
      ok: true,
      abi: [event],
    });
    expect(readPastedAbi(JSON.stringify({ abi: [event] }))).toEqual({
      ok: true,
      abi: [event],
    });
  });

  it("accepts human-readable event lines", () => {
    expect(
      readPastedAbi(
        "event Transfer(address indexed from, address indexed to, uint256 v)\nfunction x()"
      )
    ).toEqual({
      ok: true,
      abi: [
        "event Transfer(address indexed from, address indexed to, uint256 v)",
      ],
    });
  });

  it("refuses broken JSON, the wrong shape and an ABI without events", () => {
    expect(readPastedAbi("[{").ok).toBe(false);
    expect(readPastedAbi('{"foo":1}').ok).toBe(false);
    expect(readPastedAbi('[{"type":"function","name":"x"}]')).toEqual({
      ok: false,
      message: "That ABI has no events to index.",
    });
    expect(readPastedAbi("   ").ok).toBe(false);
  });
});

describe("event helpers", () => {
  it("maps parse-abi descriptors, lowercasing topic0 and picking the actor", () => {
    const [event] = eventsFromParsedAbi({
      source: "pasted",
      events: [
        {
          name: "Transfer",
          signature: "Transfer(address,address,uint256)",
          topic0: "0xDDF2",
          inputs: [{ name: "to", type: "address", indexed: true }],
          actorCandidates: ["to"],
        },
      ],
    });
    expect(event).toMatchObject({ topic0: "0xddf2", actor: "to" });
    expect(typedSignature(event)).toBe("Transfer(address indexed to)");
  });

  it("bounds progress to a whole percent", () => {
    expect(progressPercent(null)).toBeNull();
    expect(progressPercent(0.456)).toBe(45);
    expect(progressPercent(1.2)).toBe(100);
  });

  it("names the create failures people can act on", () => {
    expect(createErrorMessage(apiError("x", 409, "ALREADY_INDEXED"))).toMatch(
      /already being indexed/
    );
    expect(createErrorMessage(apiError("Server said no", 400, "OTHER"))).toBe(
      "Server said no"
    );
  });
});

describe("indexesRefetchInterval", () => {
  const view = (phase: ContractIndexView["phase"]) =>
    ({ phase }) as ContractIndexView;

  it("polls only while something is pending or backfilling", () => {
    expect(indexesRefetchInterval(undefined)).toBe(false);
    expect(indexesRefetchInterval([view("live"), view("stopped")])).toBe(false);
    expect(indexesRefetchInterval([view("live"), view("backfilling")])).toBe(
      5_000
    );
  });
  it("polls slowly while an index only waits for a retry", () => {
    const waiting = {
      phase: "live",
      nextRetryAt: "2026-12-09T12:05:00Z",
    } as ContractIndexView;
    const failed = {
      phase: "failed",
      nextRetryAt: "2026-12-09T12:05:00Z",
    } as ContractIndexView;
    expect(indexesRefetchInterval([view("live"), waiting])).toBe(30_000);
    expect(indexesRefetchInterval([failed])).toBe(false);
  });
});
