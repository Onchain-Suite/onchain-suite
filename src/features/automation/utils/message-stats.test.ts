import { describe, expect, it } from "vitest";

import {
  buildMessageRows,
  opensNoteOf,
  readableOpensNote,
  readMessageStatsPayload,
} from "./message-stats";

const nodes = [
  { id: "t", type: "trigger" },
  { id: "e1", type: "send_email", data: { subject: "Welcome" } },
  { id: "p1", type: "send_inapp", data: {} },
];

describe("buildMessageRows", () => {
  it("joins send steps to their counts, human block included", () => {
    const rows = buildMessageRows(nodes, {
      messages: [
        {
          nodeId: "e1",
          sent: 100,
          delivered: 98,
          opened: 60,
          clicked: 9,
          humanClicks: 7,
          humanClickRate: 7.14,
          opens: {
            humanEstimateLow: 20,
            humanEstimateHigh: 50,
            apple: 35,
            machine: 5,
            raw: 60,
            rates: {
              humanEstimateLow: 20.4,
              humanEstimateHigh: 51,
              apple: 35.7,
              machine: 5.1,
              raw: 61.2,
            },
          },
        },
      ],
    });
    expect(rows.map((r) => r.id)).toEqual(["e1", "p1"]);
    expect(rows[0].title).toBe("Welcome");
    expect(rows[0].counts?.human.humanClicks).toBe(7);
    expect(rows[0].counts?.human.opens?.rates.humanEstimateHigh).toBe(51);
    expect(rows[1].counts).toBeNull();
    expect(rows[1].title).toBe("In-app push");
  });

  it("keeps working on older data without the human fields", () => {
    const rows = buildMessageRows(nodes, {
      messages: [
        { nodeId: "e1", sent: 1, delivered: 1, opened: 1, clicked: 0 },
      ],
    });
    expect(rows[0].counts?.human).toEqual({
      humanClicks: null,
      humanClickRate: null,
      opens: null,
    });
  });
});

describe("v2.5 per-message fields", () => {
  it("reads clicks, goal conversions and a readable opens note", () => {
    const [row] = buildMessageRows(
      [{ id: "e1", type: "send_email", data: { subject: "Hi" } }],
      {
        messages: [
          {
            nodeId: "e1",
            sent: 10,
            clicks: 4,
            goalConversions: 2,
            opensReliable: false,
            opensNote:
              "Opens are unreliable: Apple Mail Privacy Protection and image proxies open mail automatically. Use clicks or goal conversions; opens.humanEstimateLow–High is the human range.",
          },
        ],
      }
    );
    expect(row.counts).toMatchObject({
      clicks: 4,
      goalConversions: 2,
      opensNote:
        "Opens are unreliable: Apple Mail Privacy Protection and image proxies open mail automatically.",
    });
    expect(opensNoteOf([row])).toBe(row.counts?.opensNote);
  });

  it("is null on an older backend", () => {
    const [row] = buildMessageRows([{ id: "e1", type: "send_email" }], {
      messages: [{ nodeId: "e1", sent: 1 }],
    });
    expect(row.counts).toMatchObject({
      clicks: null,
      goalConversions: null,
      opensNote: null,
    });
    expect(opensNoteOf([row])).toBeNull();
  });
});

describe("engagementAvailable", () => {
  it("treats an older backend's in-app zeroes as unknown, email as known", () => {
    const rows = buildMessageRows(nodes, {
      messages: [
        { nodeId: "e1", sent: 5, delivered: 5, opened: 1, clicked: 0 },
        { nodeId: "p1", sent: 4, delivered: 0, opened: 0, clicked: 0 },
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
          nodeId: "p1",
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
      messages: [{ nodeId: "e1", sent: 5, delivered: 0, opened: 0 }],
    });
    expect(rows[0].counts?.engagementAvailable).toBe(false);
  });

  it("treats a bare array as tracked", () => {
    const rows = buildMessageRows(nodes, [
      { nodeId: "p1", sent: 2, delivered: 2, opened: 1, clicked: 0 },
    ]);
    expect(rows[1].counts?.engagementAvailable).toBe(true);
    expect(readMessageStatsPayload([]).engagementAvailable).toBe(true);
    expect(readMessageStatsPayload({ messages: [] }).engagementAvailable).toBe(
      null
    );
  });

  it("trusts the backend flag when it sends one", () => {
    const rows = buildMessageRows(nodes, {
      messages: [
        {
          nodeId: "p1",
          sent: 4,
          delivered: 4,
          opened: 2,
          clicked: 1,
          engagementAvailable: true,
        },
        {
          nodeId: "e1",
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
        { nodeId: "e1", sent: 2, delivered: null, opened: null, clicked: null },
      ],
    });
    expect(row.counts?.engagementAvailable).toBe(false);
  });
});

describe("readableOpensNote", () => {
  it("drops sentences that name response fields", () => {
    expect(readableOpensNote("See opens.humanEstimateLow.")).toBeNull();
    expect(readableOpensNote("Plain. Words.")).toBe("Plain. Words.");
    expect(readableOpensNote(undefined)).toBeNull();
  });
});
