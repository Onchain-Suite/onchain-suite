import { describe, expect, it } from "vitest";

import {
  boundaryMessage,
  createFeatureBoundaries,
  featureDirOf,
  LEGACY_FEATURES_ALIAS,
  legacyFeatureOf,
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
    expect(run(FILE, "@/audience/contracts")).toHaveLength(1);
    expect(run(FILE, "@/auth/service/x")).toHaveLength(1);
  });

  it("allows the public entry and the client entry of another feature", () => {
    expect(run(FILE, "@/audience")).toEqual([]);
    expect(run(FILE, "@/audience/client")).toEqual([]);
  });

  it("flags client sub-paths (only the exact client entry is allowed)", () => {
    expect(run(FILE, "@/audience/client/x")).toHaveLength(1);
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

describe("legacy @/features/<f> shape (delete after the codemod)", () => {
  const LEGACY = "/r/src/features/campaigns/x.tsx";

  it.runIf(LEGACY_FEATURES_ALIAS)(
    "keeps the old rule while the flag is on",
    () => {
      expect(run(LEGACY, "@/features/audience/audience.service")).toHaveLength(
        1
      );
      expect(run(LEGACY, "@/features/core/auth/service")).toHaveLength(1);
      expect(run(LEGACY, "@/features/audience")).toEqual([]);
      expect(run(LEGACY, "@/features/audience/client")).toEqual([]);
      expect(run(LEGACY, "@/features/campaigns/utils/x")).toEqual([]);
      expect(
        run("/r/src/features/core/auth/x.ts", "@/features/core/auth/service")
      ).toEqual([]);
      expect(legacyFeatureOf("/r/src/features/core/auth/x.ts")).toBe(
        "core/auth"
      );
    }
  );

  it.runIf(!LEGACY_FEATURES_ALIAS)("bans @/features/... everywhere", () => {
    expect(
      boundaryMessage("@/features/audience", "campaigns", FEATURES, null)
    ).toMatch(/@\/<feature>/);
  });
});
