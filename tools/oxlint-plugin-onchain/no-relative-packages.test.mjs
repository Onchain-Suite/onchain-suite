import { describe, expect, it } from "vitest";

import { noRelativePackages } from "./no-relative-packages.mjs";
import { importNode, runRule } from "./run-rule.mjs";

const run = (source) =>
  runRule(noRelativePackages, "/r/src/x.ts", [importNode(source)]);

describe("onchain/no-relative-packages", () => {
  it("flags relative paths into node_modules", () => {
    expect(run("../../node_modules/foo/index")).toHaveLength(1);
  });

  it("passes normal relative and package imports", () => {
    expect(run("./local")).toEqual([]);
    expect(run("../sibling")).toEqual([]);
    expect(run("react")).toEqual([]);
  });
});
