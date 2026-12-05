// Feature boundaries (CLAUDE.md Section 15.9). Every feature is one folder under
// src/features/ and has one tsconfig alias, `@/<feature>`. For a file in
// src/features/<own>/:
//   - `@/<other>`            allowed (the feature's public entry)
//   - `@/<other>/client`     allowed (its client-component entry)
//   - `@/<other>/<deeper>`   error, for any feature <other> != <own>
//   - `@/<own>/...`          allowed freely
//   - `@/features/...`       error everywhere ("use @/<feature>")
// The set of features is read from the folder names under src/features at lint
// time, and the importing file's own feature is derived from its path, so there
// is no per-feature config.

import { existsSync, readdirSync } from "node:fs";

// TODO(delete after the `@/features/<f>` -> `@/<f>` codemod lands): while the
// tree still uses the old entry form, accept it with the old rule (deep paths
// into another feature banned, `@/features/<f>` and `.../client` allowed,
// `core/<x>` and `website/<x>` being two-level groups). Flip to false, delete
// LEGACY_* helpers and the legacy tests, and `@/features/...` becomes an error.
export const LEGACY_FEATURES_ALIAS = true;

const LEGACY_GROUPS = ["core", "website"];
const LEGACY_GROUPS_PATTERN = LEGACY_GROUPS.join("|");
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LEGACY_FEATURE_PATH = new RegExp(
  `[\\\\/]src[\\\\/]features[\\\\/](?:(${LEGACY_GROUPS_PATTERN})[\\\\/])?([^\\\\/]+)[\\\\/]`
);

export const legacyFeatureOf = (filename) => {
  const match = LEGACY_FEATURE_PATH.exec(filename);
  if (!match) return null;
  return match[1] ? `${match[1]}/${match[2]}` : match[2];
};

export const legacyDeepImportRegex = (name) =>
  new RegExp(
    `^@/features/(?!${escapeRegex(name)}(/|$))(?:(?:${LEGACY_GROUPS_PATTERN})/[^/]+|(?!(?:${LEGACY_GROUPS_PATTERN})/)[^/]+)/(?!client$).+`
  );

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

// Returns an error message for `specifier` imported from `own`, or null.
export const boundaryMessage = (specifier, own, features, legacyName) => {
  if (specifier.startsWith("@/features/")) {
    if (LEGACY_FEATURES_ALIAS) {
      return legacyName && legacyDeepImportRegex(legacyName).test(specifier)
        ? "Import another feature through its public entry @/<feature> - CLAUDE.md Section 15.9."
        : null;
    }
    return "Import a feature as @/<feature>, not @/features/<feature> - CLAUDE.md Section 15.9.";
  }
  if (!specifier.startsWith("@/")) return null;
  const [other, ...deeper] = specifier.slice(2).split("/");
  if (other === own || !features.has(other) || deeper.length === 0) return null;
  if (deeper.length === 1 && deeper[0] === "client") return null;
  return `Import another feature through its public entry @/${other} (or @/${other}/client) - CLAUDE.md Section 15.9.`;
};

export const createFeatureBoundaries = (getFeatures = listFeatures) => ({
  meta: { type: "problem", schema: [] },
  create(context) {
    const filename = context.filename ?? context.getFilename();
    const location = featureDirOf(filename);
    if (!location) return {};
    const features = getFeatures(location.dir);
    const legacyName = LEGACY_FEATURES_ALIAS ? legacyFeatureOf(filename) : null;
    const check = (node) => {
      const { source } = node;
      if (!source || typeof source.value !== "string") return;
      const message = boundaryMessage(
        source.value,
        location.own,
        features,
        legacyName
      );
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
