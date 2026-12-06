import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BuilderIssuesPanel } from "./builder-issues-panel";
import type { BuilderIssue } from "@/automation/utils/builder-issues";

const issue = (
  over: Partial<BuilderIssue> & Pick<BuilderIssue, "id">
): BuilderIssue => ({
  code: "backend.bad",
  source: "server",
  message: "Something is wrong",
  ...over,
  severity: over.severity ?? "error",
});

function setup(
  issues: BuilderIssue[],
  over: Partial<Parameters<typeof BuilderIssuesPanel>[0]> = {}
) {
  const onFocusNode = vi.fn();
  const onRecheck = vi.fn();
  const labelForNode = vi.fn((id: string) => `Step ${id}`);
  render(
    <BuilderIssuesPanel
      issues={issues}
      labelForNode={labelForNode}
      onFocusNode={onFocusNode}
      onRecheck={onRecheck}
      {...over}
    />
  );
  return { onFocusNode, onRecheck, labelForNode };
}

describe("BuilderIssuesPanel", () => {
  it("renders nothing when there are no issues", () => {
    setup([]);
    expect(
      screen.queryByRole("region", { name: "Automation issues" })
    ).toBeNull();
    expect(screen.queryByText(/issue/)).toBeNull();
  });

  it("summarises a single error with singular wording", () => {
    setup([issue({ id: "1" })]);
    expect(screen.getByText("1 issue blocks go-live")).toBeTruthy();
  });

  it("summarises several errors with plural wording", () => {
    setup([issue({ id: "1" }), issue({ id: "2" })]);
    expect(screen.getByText("2 issues block go-live")).toBeTruthy();
  });

  it("summarises warnings only", () => {
    setup([issue({ id: "1", severity: "warning" })]);
    expect(screen.getByText("1 warning")).toBeTruthy();
  });

  it("joins errors and warnings in one summary", () => {
    setup([
      issue({ id: "1" }),
      issue({ id: "2", severity: "warning" }),
      issue({ id: "3", severity: "warning" }),
    ]);
    expect(
      screen.getByText("1 issue blocks go-live · 2 warnings")
    ).toBeTruthy();
  });

  it("shows the message, hint and backend code of an issue", () => {
    setup([issue({ id: "1", hint: "Try this", code: "graph.cycle" })]);
    expect(screen.getByText("Something is wrong")).toBeTruthy();
    expect(screen.getByText("Try this")).toBeTruthy();
    expect(screen.getByText("graph.cycle")).toBeTruthy();
  });

  it("hides local codes and shows Whole flow for an issue with no step", () => {
    setup([issue({ id: "1", code: "local.missing" })]);
    expect(screen.queryByText("local.missing")).toBeNull();
    expect(screen.getByText("Whole flow")).toBeTruthy();
  });

  it("a whole-flow issue is not clickable and has no Fix chip", () => {
    const { onFocusNode } = setup([issue({ id: "1" })]);
    expect(screen.queryByText("Fix")).toBeNull();
    fireEvent.click(screen.getByText("Something is wrong"));
    expect(onFocusNode).not.toHaveBeenCalled();
  });

  it("names the step an issue points at and focuses it on click", () => {
    const { onFocusNode, labelForNode } = setup([
      issue({ id: "1", nodeId: "n7" }),
    ]);
    expect(labelForNode).toHaveBeenCalledWith("n7");
    expect(screen.getByText("Step n7")).toBeTruthy();
    expect(screen.getByText("Fix")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Step n7/ }));
    expect(onFocusNode).toHaveBeenCalledTimes(1);
    expect(onFocusNode).toHaveBeenCalledWith("n7");
  });

  it("falls back to Whole flow when the step label is empty", () => {
    setup([issue({ id: "1", nodeId: "n7" })], { labelForNode: () => "" });
    expect(screen.getByText("Whole flow")).toBeTruthy();
  });

  it("calls onRecheck from the Re-check button", () => {
    const { onRecheck } = setup([issue({ id: "1" })]);
    fireEvent.click(screen.getByRole("button", { name: "Re-check" }));
    expect(onRecheck).toHaveBeenCalledTimes(1);
  });

  it("while checking, shows Checking and disables the button", () => {
    const { onRecheck } = setup([issue({ id: "1" })], { checking: true });
    const btn = screen.getByRole("button", { name: "Checking…" });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onRecheck).not.toHaveBeenCalled();
  });

  it("shows the Graph changed badge only when stale", () => {
    setup([issue({ id: "1" })], { stale: true });
    expect(screen.getByText("Graph changed")).toBeTruthy();
  });

  it("omits the Graph changed badge by default", () => {
    setup([issue({ id: "1" })]);
    expect(screen.queryByText("Graph changed")).toBeNull();
  });

  it("collapses and re-expands the list from the header", () => {
    setup([issue({ id: "1" })]);
    const header = screen.getByRole("button", { name: /issue blocks go-live/ });
    expect(header.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(header);
    expect(header.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Something is wrong")).toBeNull();
    fireEvent.click(header);
    expect(screen.getByText("Something is wrong")).toBeTruthy();
  });

  it("lists every issue in order inside the labelled region", () => {
    setup([
      issue({ id: "1", message: "First" }),
      issue({ id: "2", message: "Second", severity: "warning" }),
    ]);
    const region = screen.getByRole("region", { name: "Automation issues" });
    const items = within(region).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      expect.stringContaining("First"),
      expect.stringContaining("Second"),
    ]);
  });
});
