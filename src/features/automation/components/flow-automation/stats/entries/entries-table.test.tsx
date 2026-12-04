import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EntriesTable } from "./entries-table";
import {
  type EntryRow,
  readEntryRow,
} from "@/features/automation/utils/entry-rows";

const row = (raw: Record<string, unknown>) => readEntryRow(raw) as EntryRow;

const enrolment = row({
  id: "e1",
  wallet: "0xabc",
  email: "ada@acme.io",
  enrolledAt: "2026-12-03T10:15:00.000Z",
  outcome: "completed",
  revenue: null,
  path: "Path A",
  emailKind: "company",
  matchedEvent: { name: "purchase", occurredAt: "2026-12-04T09:00:00.000Z" },
});

const person = row({
  id: "c1",
  wallet: "0xdef",
  email: "bo@gmail.com",
  timestamp: "2026-12-05T08:00:00.000Z",
  firstEnrolledAt: "2026-11-20T08:00:00.000Z",
  lastEnrolledAt: "2026-12-05T08:00:00.000Z",
  enrolments: 3,
  revenue: 42,
  emailKind: "personal",
});

const headers = () =>
  screen.getAllByRole("columnheader").map((h) => h.textContent);

describe("EntriesTable", () => {
  it("each-enrolment mode shows the enrolment time, path and outcome", () => {
    render(
      <EntriesTable rows={[enrolment]} groupBy="entry" showMatchedEvent />
    );
    expect(headers()).toEqual([
      "Contact",
      "Email type",
      "Enrolled",
      "Path",
      "Outcome",
      "Did event",
      "Revenue",
    ]);
    const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells[1]).toHaveTextContent("Company");
    const time = cells[2].querySelector("time") as HTMLElement;
    expect(time).toHaveAttribute("dateTime", "2026-12-03T10:15:00.000Z");
    // Relative time on hover.
    expect(time.getAttribute("title")).toBeTruthy();
    expect(cells[3]).toHaveTextContent("Path A");
    expect(cells[4]).toHaveTextContent("completed");
    expect(cells[5]).toHaveTextContent("purchase");
    expect(cells[5].querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-12-04T09:00:00.000Z"
    );
    // Unknown revenue is a dash, never $0, and screen readers hear "No data".
    expect(cells[6]).toHaveTextContent("-");
    expect(cells[6]).toHaveTextContent("No data");
    expect(cells[6]).not.toHaveTextContent("$0");
  });

  it("each-person mode shows first and last enrolment and the count", () => {
    render(
      <EntriesTable
        rows={[person]}
        groupBy="contact"
        showMatchedEvent={false}
      />
    );
    expect(headers()).toEqual([
      "Contact",
      "Email type",
      "First enrolled",
      "Last enrolled",
      "Enrolments",
      "Revenue",
    ]);
    const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells[1]).toHaveTextContent("Personal");
    expect(cells[2].querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-11-20T08:00:00.000Z"
    );
    expect(cells[3].querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-12-05T08:00:00.000Z"
    );
    expect(cells[4]).toHaveTextContent("3");
    expect(cells[5]).toHaveTextContent("$42");
  });

  it("person mode on a backend that did not group falls back to the enrolment date", () => {
    const old = row({ id: "x", timestamp: "2026-12-01T00:00:00.000Z" });
    render(
      <EntriesTable rows={[old]} groupBy="contact" showMatchedEvent={false} />
    );
    const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells[1]).toHaveTextContent("-");
    expect(cells[2].querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-12-01T00:00:00.000Z"
    );
    expect(cells[4]).toHaveTextContent("-");
  });
});
