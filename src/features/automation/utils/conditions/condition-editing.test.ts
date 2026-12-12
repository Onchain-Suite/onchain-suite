import { describe, expect, it } from "vitest";

import {
  type ConditionDraft,
  emptyEventLeaf,
  emptyFieldLeaf,
  type SubgroupDraft,
} from "./condition-draft";
import {
  addChild,
  appendGroup,
  newLeaf,
  removeChild,
  removeRowById,
  replaceChild,
  replaceRowById,
} from "./condition-editing";

const group = (): SubgroupDraft => ({
  id: "g",
  kind: "group",
  mode: "all",
  children: [emptyEventLeaf("a"), emptyEventLeaf("b")],
});

describe("newLeaf", () => {
  it("starts a field rule when field is offered first", () => {
    expect(newLeaf(["field", "event"], "any").kind).toBe("field");
  });

  it("starts an event rule otherwise, in the days window for days editors", () => {
    expect(newLeaf(["event"], "any")).toMatchObject({
      kind: "event",
      since: "entry",
    });
    expect(newLeaf(["event"], "days")).toMatchObject({
      kind: "event",
      since: "days",
    });
    expect(newLeaf([], "entry").kind).toBe("event");
  });
});

describe("appendGroup", () => {
  it("adds a group that matches the opposite way from the root", () => {
    const draft: ConditionDraft = { mode: "all", rows: [emptyEventLeaf()] };
    const next = appendGroup(draft, emptyFieldLeaf());
    expect(next.rows).toHaveLength(2);
    expect(next.rows[1]).toMatchObject({ kind: "group", mode: "any" });
    expect(
      appendGroup({ mode: "any", rows: [] }, emptyFieldLeaf()).rows[0]
    ).toMatchObject({ mode: "all" });
    expect(draft.rows).toHaveLength(1);
  });
});

describe("row helpers", () => {
  const rows = [emptyEventLeaf("a"), emptyEventLeaf("b")];

  it("replace and remove by id", () => {
    const repl = emptyEventLeaf("z");
    expect(replaceRowById(rows, rows[1].id, repl)).toEqual([rows[0], repl]);
    expect(removeRowById(rows, rows[0].id)).toEqual([rows[1]]);
  });

  it("an unknown id changes nothing", () => {
    expect(replaceRowById(rows, "nope", emptyEventLeaf())).toEqual(rows);
    expect(removeRowById(rows, "nope")).toEqual(rows);
  });
});

describe("group child helpers", () => {
  it("replace, remove and add children without touching the original", () => {
    const g = group();
    const [a, b] = g.children;
    const z = emptyEventLeaf("z");
    expect(replaceChild(g, a.id, z).children).toEqual([z, b]);
    expect(removeChild(g, b.id).children).toEqual([a]);
    expect(addChild(g, z).children).toEqual([a, b, z]);
    expect(removeChild(g, "nope").children).toEqual([a, b]);
    expect(g.children).toEqual([a, b]);
  });
});
