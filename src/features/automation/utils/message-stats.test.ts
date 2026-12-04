import { describe, expect, it } from "vitest";

import {
  buildMessageRows,
  clicksOf,
  opensNoteOf,
  readableOpensNote,
  readMessageStatsPayload,
} from "./message-stats";

const nodes = [
  { id: "t", type: "trigger", data: {} },
  { id: "nudge", type: "email", data: { subject: "Finish your passport" } },
  { id: "push", type: "inapp", data: { title: "Hi" } },
];

describe("buildMessageRows", () => {
  it("keeps only send steps, in order, joined to their counts", () => {
    const rows = buildMessageRows(nodes, {
      messages: [{ nodeId: "nudge", sent: 10, opened: 8, clicked: 3 }],
    });
    expect(rows.map((r) => r.id)).toEqual(["nudge", "push"]);
    expect(rows[0]).toMatchObject({
      title: "Finish your passport",
      channel: "Email",
    });
    expect(rows[1].counts).toBeNull();
  });

  it("reads the v2.5 clicks, goal conversions and opens fields", () => {
    const [row] = buildMessageRows(nodes, {
      messages: [
        {
          nodeId: "nudge",
          sent: 100,
          clicked: 40,
          clicks: 31,
          goalConversions: 7,
          opensReliable: false,
          opensNote:
            "Opens are unreliable: Apple Mail opens mail itself. Use opens.humanEstimateLow for a floor.",
          opens: { humanEstimateLow: 12, humanEstimateHigh: 30 },
        },
      ],
    });
    expect(row.counts).toMatchObject({
      clicks: 31,
      goalConversions: 7,
      opensUnreliable: true,
      opensEstimate: { low: 12, high: 30 },
      opensNote: "Opens are unreliable: Apple Mail opens mail itself.",
    });
    if (!row.counts) throw new Error("no counts");
    expect(clicksOf(row.counts)).toBe(31);
  });

  it("leaves the v2.5 fields null on an older backend", () => {
    const [row] = buildMessageRows(nodes, {
      messages: [{ nodeId: "nudge", sent: 5, clicked: 2 }],
    });
    expect(row.counts).toMatchObject({
      clicks: null,
      goalConversions: null,
      opensUnreliable: false,
      opensNote: null,
      opensEstimate: null,
    });
    if (!row.counts) throw new Error("no counts");
    expect(clicksOf(row.counts)).toBe(2);
  });

  it("never throws on an unreadable payload", () => {
    expect(buildMessageRows(nodes, null)).toHaveLength(2);
    expect(buildMessageRows(nodes, { messages: [1, "x", {}] })).toHaveLength(2);
  });
});

describe("engagementAvailable", () => {
  it("treats an older backend's in-app zeroes as unknown, email as known", () => {
    const rows = buildMessageRows(nodes, {
      messages: [
        { nodeId: "nudge", sent: 5, delivered: 5, opened: 1, clicked: 0 },
        { nodeId: "push", sent: 4, delivered: 0, opened: 0, clicked: 0 },
      ],
    });
    expect(rows[0].counts?.engagementAvailable).toBe(true);
    expect(rows[1].counts?.engagementAvailable).toBe(false);
  });

  it("reads { messages, engagementAvailable } and in-app `viewed`", () => {
    const rows = buildMessageRows(nodes, {
      engagementAvailable: true,
      messages: [
        {
          nodeId: "push",
          channel: "inapp",
          sent: 4,
          delivered: 4,
          viewed: 3,
          clicked: 1,
        },
      ],
    });
    expect(rows[1].counts).toMatchObject({
      engagementAvailable: true,
      delivered: 4,
      opened: 3,
      clicked: 1,
    });
  });

  it("applies a response-level false to every step", () => {
    const rows = buildMessageRows(nodes, {
      engagementAvailable: false,
      messages: [{ nodeId: "nudge", sent: 5, delivered: 0, opened: 0 }],
    });
    expect(rows[0].counts?.engagementAvailable).toBe(false);
  });

  it("reads a bare array as tracked", () => {
    const rows = buildMessageRows(nodes, [
      { nodeId: "push", sent: 2, delivered: 2, opened: 1, clicked: 0 },
    ]);
    expect(rows[1].counts).toMatchObject({
      engagementAvailable: true,
      sent: 2,
      opened: 1,
    });
    expect(readMessageStatsPayload([]).engagementAvailable).toBe(true);
    expect(readMessageStatsPayload({ messages: [] }).engagementAvailable).toBe(
      null
    );
  });

  it("trusts the backend flag when it sends one", () => {
    const rows = buildMessageRows(nodes, {
      messages: [
        {
          nodeId: "push",
          sent: 4,
          delivered: 4,
          opened: 2,
          clicked: 1,
          engagementAvailable: true,
        },
        {
          nodeId: "nudge",
          sent: 5,
          delivered: 0,
          opened: 0,
          clicked: 0,
          engagementAvailable: false,
        },
      ],
    });
    expect(rows[0].counts?.engagementAvailable).toBe(false);
    expect(rows[1].counts?.engagementAvailable).toBe(true);
  });

  it("reads null engagement as unknown", () => {
    const [row] = buildMessageRows([nodes[1]], {
      messages: [
        {
          nodeId: "nudge",
          sent: 2,
          delivered: null,
          opened: null,
          clicked: null,
        },
      ],
    });
    expect(row.counts?.engagementAvailable).toBe(false);
  });
});

describe("readableOpensNote / opensNoteOf", () => {
  it("drops sentences written for API readers", () => {
    expect(readableOpensNote("Use opens.humanEstimateHigh.")).toBeNull();
    expect(readableOpensNote("")).toBeNull();
  });

  it("takes the first note any row carries", () => {
    const rows = buildMessageRows(nodes, {
      messages: [{ nodeId: "push", opensNote: "Opens are unreliable." }],
    });
    expect(opensNoteOf(rows)).toBe("Opens are unreliable.");
  });
});
