import { describe, expect, it } from "vitest";

import {
  noExtraneousDependencies,
  packageNameOf,
} from "./no-extraneous-dependencies.mjs";
import { importNode, runRule } from "./run-rule.mjs";

// Resolves the repo's real package.json (react = dep, vitest = devDep).
const APP = `${process.cwd()}/src/features/x/a.tsx`;
const TEST = `${process.cwd()}/src/features/x/a.test.tsx`;
const run = (file, source, extra) =>
  runRule(noExtraneousDependencies, file, [importNode(source, extra)]);

describe("packageNameOf", () => {
  it("normalises specifiers and skips non-packages", () => {
    expect(packageNameOf("@tanstack/react-query/devtools")).toBe(
      "@tanstack/react-query"
    );
    expect(packageNameOf("axios/lib/x")).toBe("axios");
    expect(packageNameOf("./a")).toBeNull();
    expect(packageNameOf("@/lib/x")).toBeNull();
    expect(packageNameOf("node:fs")).toBeNull();
    expect(packageNameOf("fs")).toBeNull();
  });
});

describe("onchain/no-extraneous-dependencies", () => {
  it("flags a package missing from package.json", () => {
    expect(run(APP, "totally-not-installed-pkg")).toHaveLength(1);
  });

  it("allows declared dependencies and builtins", () => {
    expect(run(APP, "react")).toEqual([]);
    expect(run(APP, "node:path")).toEqual([]);
    expect(run(APP, "@/lib/x")).toEqual([]);
  });

  it("allows devDependencies only in tests, config and type-only imports", () => {
    expect(run(APP, "vitest")).toHaveLength(1);
    expect(run(TEST, "vitest")).toEqual([]);
    expect(run(APP, "vitest", { importKind: "type" })).toEqual([]);
  });
});
