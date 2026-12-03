import { describe, expect, it } from "vitest";

import type { EmailSummary } from "../contracts/emails";
import {
  deliveredShare,
  overviewAnswer,
  startOfLocalDay,
  summarizeToday,
} from "./overview";

const email = (
  status: string,
  over: Partial<EmailSummary> = {}
): EmailSummary => ({
  id: `em_${Math.random()}`,
  environment: "live",
  from: "a@acme.xyz",
  subject: "s",
  created_at: "2026-12-02T09:00:00.000Z",
  status,
  scheduled_at: null,
  recipient_count: 1,
  tags: [],
  ...over,
});

describe("startOfLocalDay", () => {
  it("is the viewer's midnight on the same day", () => {
    const d = startOfLocalDay(new Date(2026, 11, 2, 15, 42, 7));
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 2]);
    expect([d.getHours(), d.getMinutes(), d.getSeconds()]).toEqual([0, 0, 0]);
  });
});

describe("summarizeToday", () => {
  it("counts live emails by outcome and keeps test apart", () => {
    const s = summarizeToday(
      [
        email("delivered", { recipient_count: 3 }),
        email("delivered"),
        email("partially_failed", { recipient_count: 2 }),
        email("failed"),
        email("sending"),
        email("queued"),
        email("scheduled"),
        email("canceled"),
        email("delivered", { environment: "test", recipient_count: 9 }),
      ],
      false
    );
    expect(s).toEqual({
      emails: 8,
      recipients: 11,
      delivered: 2,
      problems: 2,
      inFlight: 2,
      scheduled: 1,
      canceled: 1,
      test: 1,
      partial: false,
    });
  });

  it("marks a page with more behind it as partial", () => {
    expect(summarizeToday([], true).partial).toBe(true);
  });

  it("counts an unknown future status as an email but in no bucket", () => {
    const s = summarizeToday([email("quarantined")], false);
    expect(s.emails).toBe(1);
    expect(s.delivered + s.problems + s.inFlight + s.scheduled).toBe(0);
  });
});

describe("deliveredShare / overviewAnswer", () => {
  it("is null until something settles, then a rounded percentage", () => {
    const none = summarizeToday([email("queued")], false);
    expect(deliveredShare(none)).toBeNull();
    const some = summarizeToday(
      [email("delivered"), email("delivered"), email("failed")],
      false
    );
    expect(deliveredShare(some)).toBe("67%");
  });

  it("answers in one sentence, saying when it is a lower bound", () => {
    expect(overviewAnswer(summarizeToday([], false))).toBe(
      "No emails sent through the API today."
    );
    expect(overviewAnswer(summarizeToday([email("delivered")], true))).toBe(
      "At least 1 live email today."
    );
    expect(
      overviewAnswer(
        summarizeToday(
          [
            email("sent"),
            email("sent"),
            email("sent", { environment: "test" }),
          ],
          false
        )
      )
    ).toBe("2 live emails today, plus 1 with a test key.");
    expect(
      overviewAnswer(
        summarizeToday([email("sent", { environment: "test" })], false)
      )
    ).toBe("No live emails today, plus 1 with a test key.");
  });
});
