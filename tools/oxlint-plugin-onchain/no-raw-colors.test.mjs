import { describe, expect, it } from "vitest";

import { noRawColors } from "./no-raw-colors.mjs";
import { literalNode, runRule, templateNode } from "./run-rule.mjs";

const flag = (text) =>
  runRule(noRawColors, "/r/src/x.tsx", [literalNode(text)]);

describe("onchain/no-raw-colors", () => {
  it("flags raw palette classes", () => {
    expect(flag("p-2 text-blue-600")).toHaveLength(1);
    expect(flag("bg-red-50 dark:bg-red-900")).toHaveLength(1);
  });

  it("flags white and black", () => {
    expect(flag("text-white")).toHaveLength(1);
    expect(flag("hover:bg-black")).toHaveLength(1);
  });

  it("flags colors inside arbitrary values", () => {
    expect(flag("bg-[#fff]")).toHaveLength(1);
    expect(flag("shadow-[0_1px_rgba(0,0,0,0.1)]")).toHaveLength(1);
    expect(flag("bg-[linear-gradient(red,#abc)]")).toHaveLength(1);
  });

  it("checks template literal chunks", () => {
    const messages = runRule(noRawColors, "/r/src/x.tsx", [
      templateNode("rounded border-green-500 "),
    ]);
    expect(messages).toHaveLength(1);
  });

  it("passes semantic tokens and unrelated strings", () => {
    expect(flag("bg-primary text-foreground border-border")).toEqual([]);
    expect(flag("bg-success-bg text-success")).toEqual([]);
    expect(flag("text-white-space")).toEqual([]);
    expect(flag("bg-[var(--card)] w-[10px]")).toEqual([]);
    expect(flag("Hello world")).toEqual([]);
  });

  it("ignores non-string literals", () => {
    expect(runRule(noRawColors, "/r/src/x.tsx", [literalNode(42)])).toEqual([]);
  });
});
