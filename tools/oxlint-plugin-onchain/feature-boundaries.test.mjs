import { describe, expect, it } from "vitest";

import {
  boundaryMessage,
  createFeatureBoundaries,
  featureDirOf,
  listFeatures,
} from "./feature-boundaries.mjs";
import { importNode, runRule } from "./run-rule.mjs";

const FEATURES = new Set(["audience", "campaigns", "auth", "website"]);
const rule = createFeatureBoundaries(() => FEATURES);
const FILE = "/repo/src/features/campaigns/components/x.tsx";
const run = (filename, source) => runRule(rule, filename, [importNode(source)]);

describe("featureDirOf", () => {
  it("derives the features dir and own feature from the path", () => {
    expect(featureDirOf(FILE)).toEqual({
      dir: "/repo/src/features",
      own: "campaigns",
    });
    expect(featureDirOf("/r/src/shared/x.ts")).toBeNull();
  });
});

describe("listFeatures", () => {
  it("reads feature folder names from disk", () => {
    const features = listFeatures(`${process.cwd()}/src/features`);
    expect(features.has("campaigns")).toBe(true);
    expect(features.has("audience")).toBe(true);
  });
});

describe("onchain/feature-boundaries (new @/<feature> shape)", () => {
  it("flags a deep import into another feature", () => {
    expect(run(FILE, "@/audience/audience.service")).toHaveLength(1);
    expect(run(FILE, "@/audience/contracts/imports")).toHaveLength(1);
    expect(run(FILE, "@/auth/service/x")).toHaveLength(1);
  });

  it("allows the public, client, catalog and contracts entries of another feature", () => {
    expect(run(FILE, "@/audience")).toEqual([]);
    expect(run(FILE, "@/audience/client")).toEqual([]);
    expect(run(FILE, "@/audience/catalog")).toEqual([]);
    expect(run(FILE, "@/audience/contracts")).toEqual([]);
  });

  it("flags client sub-paths (only the exact client entry is allowed)", () => {
    expect(run(FILE, "@/audience/client/x")).toHaveLength(1);
    expect(run(FILE, "@/audience/catalog/x")).toHaveLength(1);
  });

  it("allows anything inside the own feature", () => {
    expect(run(FILE, "@/campaigns/utils/x")).toEqual([]);
    expect(run(FILE, "@/campaigns")).toEqual([]);
  });

  it("ignores shared aliases and packages", () => {
    expect(run(FILE, "@/components/ui/button")).toEqual([]);
    expect(run(FILE, "@/lib/utils")).toEqual([]);
    expect(run(FILE, "react")).toEqual([]);
  });

  it("ignores files outside src/features", () => {
    expect(run("/r/src/shared/x.ts", "@/audience/audience.service")).toEqual(
      []
    );
  });

  it("checks re-exports too", () => {
    const messages = runRule(rule, FILE, [
      {
        type: "ExportAllDeclaration",
        source: { type: "Literal", value: "@/audience/x" },
      },
    ]);
    expect(messages).toHaveLength(1);
  });

  it("derives a feature from the folder list, not from alias-looking names", () => {
    // `hooks` is a shared alias, not a feature, so deep paths are fine.
    expect(run(FILE, "@/hooks/use-thing")).toEqual([]);
  });
});

describe("@/features/... is retired", () => {
  it("flags the old @/features/<f> form, even for the own feature", () => {
    expect(run(FILE, "@/features/audience")).toHaveLength(1);
    expect(run(FILE, "@/features/campaigns/utils/x")).toHaveLength(1);
    expect(
      boundaryMessage("@/features/audience", "campaigns", FEATURES)
    ).toMatch(/@\/<feature>/);
  });
});
