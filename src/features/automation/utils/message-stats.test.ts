import { describe, expect, it } from "vitest";

import {
  buildMessageRows,
  clicksOf,
  opensNoteOf,
  readableOpensNote,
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
