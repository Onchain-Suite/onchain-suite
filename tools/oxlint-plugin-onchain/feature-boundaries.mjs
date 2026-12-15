// Feature boundaries (CLAUDE.md Section 15.9). Every feature is one folder under
// src/features/ and has one tsconfig alias, `@/<feature>`. For a file in
// src/features/<own>/:
//   - `@/<other>`            allowed (the feature's public entry)
//   - `@/<other>/client`     allowed (its client-component entry)
//   - `@/<other>/contracts`  allowed (its backend contract types)
//   - `@/<other>/catalog`    allowed (its pure data entry: static catalogs and
//                            pure functions, no hooks/services, safe for
//                            marketing routes)
//   - `@/<other>/<deeper>`   error, for any feature <other> != <own>
//   - `@/<own>/...`          allowed freely
//   - `@/...`       error everywhere ("use @/<feature>")
// The set of features is read from the folder names under src/features at lint
// time, and the importing file's own feature is derived from its path, so there
// is no per-feature config.

import { existsSync, readdirSync } from "node:fs";

// "<root>/src/features/<own>/..." -> { root of src/features, own }.
const FEATURE_PATH = /^(.*[\\/]src[\\/]features)[\\/]([^\\/]+)[\\/]/;

export const featureDirOf = (filename) => {
  const match = FEATURE_PATH.exec(filename);
  return match ? { dir: match[1], own: match[2] } : null;
};

const featureListCache = new Map();

export const listFeatures = (dir) => {
  if (!featureListCache.has(dir)) {
    featureListCache.set(
      dir,
      new Set(
        existsSync(dir)
          ? readdirSync(dir, { withFileTypes: true })
              .filter((entry) => entry.isDirectory())
              .map((entry) => entry.name)
          : []
      )
    );
  }
  return featureListCache.get(dir);
};

// Entries of another feature that may be imported (the bare `@/<other>` too).
const PUBLIC_ENTRIES = new Set(["catalog", "client", "contracts"]);

// Returns an error message for `specifier` imported from `own`, or null.
export const boundaryMessage = (specifier, own, features) => {
  if (specifier.startsWith("@/features/")) {
    return "Import a feature as @/<feature>, not @/features/<feature> - CLAUDE.md Section 15.9.";
  }
  if (!specifier.startsWith("@/")) return null;
  const [other, ...deeper] = specifier.slice(2).split("/");
  if (other === own || !features.has(other) || deeper.length === 0) return null;
  if (deeper.length === 1 && PUBLIC_ENTRIES.has(deeper[0])) return null;
  return `Import another feature through @/${other}, @/${other}/client, @/${other}/catalog or @/${other}/contracts - CLAUDE.md Section 15.9.`;
};

export const createFeatureBoundaries = (getFeatures = listFeatures) => ({
  meta: { type: "problem", schema: [] },
  create(context) {
    const filename = context.filename ?? context.getFilename();
    const location = featureDirOf(filename);
    if (!location) return {};
    const features = getFeatures(location.dir);
    const check = (node) => {
      const { source } = node;
      if (!source || typeof source.value !== "string") return;
      const message = boundaryMessage(source.value, location.own, features);
      if (message) context.report({ node: source, message });
    };
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
});

export const featureBoundaries = createFeatureBoundaries();
