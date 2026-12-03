import { describe, expect, it } from "vitest";

import {
  DEFAULT_GRID_SETTINGS,
  hiddenOf,
  moveColumn,
  parseLayout,
  reconcileOrder,
  visibilityOf,
} from "./contacts-grid-layout";

const IDS = ["select", "contact", "stage", "value", "actions"];

describe("reconcileOrder", () => {
  it("keeps a saved order that matches the columns", () => {
    const saved = ["select", "value", "contact", "stage", "actions"];
    expect(reconcileOrder(saved, IDS)).toEqual(saved);
  });

  it("starts from the definition order when nothing is saved", () => {
    expect(reconcileOrder([], IDS)).toEqual(IDS);
  });

  it("drops columns that no longer exist", () => {
    const saved = ["select", "gone", "value", "contact", "stage", "actions"];
    expect(reconcileOrder(saved, IDS)).toEqual([
      "select",
      "value",
      "contact",
      "stage",
      "actions",
    ]);
  });

  it("places a new column after the column it follows in the definition", () => {
    const saved = ["select", "value", "contact", "actions"];
    // "stage" is new; in the definition it follows "contact".
    expect(reconcileOrder(saved, IDS)).toEqual([
      "select",
      "value",
      "contact",
      "stage",
      "actions",
    ]);
  });

  it("puts a new first column first and ignores duplicates", () => {
    expect(
      reconcileOrder(["contact", "contact", "stage", "value", "actions"], IDS)
    ).toEqual(IDS);
  });
});

describe("moveColumn", () => {
  it("moves a column forward and back", () => {
    expect(moveColumn(IDS, "contact", "value")).toEqual([
      "select",
      "stage",
      "value",
      "contact",
      "actions",
    ]);
    expect(moveColumn(IDS, "value", "contact")).toEqual([
      "select",
      "value",
      "contact",
      "stage",
      "actions",
    ]);
  });

  it("returns the same order for a drop on itself or an unknown id", () => {
    expect(moveColumn(IDS, "stage", "stage")).toBe(IDS);
    expect(moveColumn(IDS, "stage", "nope")).toBe(IDS);
  });
});

describe("parseLayout", () => {
  it("reads a saved layout", () => {
    const layout = {
      order: IDS,
      hidden: ["stage"],
      settings: {
        density: "comfortable",
        columnLines: true,
        rowStripes: false,
      },
    };
    expect(parseLayout(JSON.stringify(layout))).toEqual(layout);
  });

  it("fills settings it cannot read with the defaults", () => {
    const raw = JSON.stringify({
      order: IDS,
      hidden: [],
      settings: { density: "huge", columnLines: "yes" },
    });
    expect(parseLayout(raw)?.settings).toEqual(DEFAULT_GRID_SETTINGS);
  });

  it("rejects nothing, bad JSON and the wrong shape", () => {
    expect(parseLayout(null)).toBeNull();
    expect(parseLayout("{not json")).toBeNull();
    expect(parseLayout(JSON.stringify({ order: "a", hidden: [] }))).toBeNull();
    expect(parseLayout(JSON.stringify([1, 2]))).toBeNull();
  });
});

describe("visibility", () => {
  it("round-trips hidden ids through a visibility map", () => {
    const map = visibilityOf(["stage", "value"]);
    expect(map).toEqual({ stage: false, value: false });
    expect(hiddenOf({ ...map, contact: true })).toEqual(["stage", "value"]);
  });
});
