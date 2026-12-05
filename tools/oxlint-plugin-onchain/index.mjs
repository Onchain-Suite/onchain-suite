// Local oxlint JS plugin (ESLint-compatible rule API). Registered in
// .oxlintrc.json as `jsPlugins: ["./tools/oxlint-plugin-onchain/index.mjs"]`;
// rules are addressed as `onchain/<rule>`. One rule per file.

import { featureBoundaries } from "./feature-boundaries.mjs";
import { noExtraneousDependencies } from "./no-extraneous-dependencies.mjs";
import { noInlineObjectTypes } from "./no-inline-object-types.mjs";
import { noRawColors } from "./no-raw-colors.mjs";
import { noRelativePackages } from "./no-relative-packages.mjs";

const plugin = {
  meta: { name: "onchain" },
  rules: {
    "feature-boundaries": featureBoundaries,
    "no-extraneous-dependencies": noExtraneousDependencies,
    "no-inline-object-types": noInlineObjectTypes,
    "no-raw-colors": noRawColors,
    "no-relative-packages": noRelativePackages,
  },
};

export default plugin;
