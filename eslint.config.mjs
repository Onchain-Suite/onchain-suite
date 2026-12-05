import { FlatCompat } from "@eslint/eslintrc";
import js from "@eslint/js";
import typescriptPlugin from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";
import checkFilePlugin from "eslint-plugin-check-file";
import prettierConfig from "eslint-config-prettier";
import importPlugin from "eslint-plugin-import";
import jsxA11yPlugin from "eslint-plugin-jsx-a11y";
import prettierPlugin from "eslint-plugin-prettier";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";
import simpleImportSortPlugin from "eslint-plugin-simple-import-sort";
import unusedImportsPlugin from "eslint-plugin-unused-imports";
import { readdirSync } from "fs";
import { dirname } from "path";
import { fileURLToPath } from "url";

// Shared by the main rule set and the src/shared/components override below.
const BASE_IMPORT_PATTERNS = [
  {
    group: ["@heroicons/*", "@phosphor-icons/*", "lucide-react"],
    message:
      "Use Hugeicons (@hugeicons/core-free-icons) via the Icon wrapper or hugeicon() - CLAUDE.md Section 5.",
  },
  {
    group: ["../../*"],
    message:
      "Go up at most one level (./ or ../); use an @/ alias beyond that - CLAUDE.md Section 15.8.",
  },
  {
    group: [
      "@/shared/*",
      "@/ui/*",
      "@/auth/*",
      "@/onchain-suite-website/*",
    ],
    message:
      "Use the canonical alias: @/components, @/hooks, @/layout, @/types, @/config, @/utils, @/services, @/providers or @/features/... - CLAUDE.md Section 15.8.",
  },
];

// The light primitives of src/shared/components/common come through its
// barrel. Files inside src/shared/components use paths (no barrel cycles).
const COMMON_BARREL_PATTERN = {
  regex:
    "^@/components/common/(hugeicon|chain-logo|empty-state|section-empty|markdown-lite)$",
  message: 'Import from "@/components/common" - CLAUDE.md Section 15.8.',
};


// Feature boundaries (CLAUDE.md Section 15.9): a feature reaches another feature
// only through its public entry (@/features/<name>, or @/features/core/<x> and
// @/features/website/<x> for the two-level groups). One block per feature.
const FEATURES_DIR = "src/features";
const NESTED_FEATURE_GROUPS = new Set(["core", "website"]);
const featureNames = readdirSync(FEATURES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) =>
    NESTED_FEATURE_GROUPS.has(entry.name)
      ? readdirSync(`${FEATURES_DIR}/${entry.name}`, { withFileTypes: true })
          .filter((child) => child.isDirectory())
          .map((child) => `${entry.name}/${child.name}`)
      : [entry.name]
  );
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const GROUPS_PATTERN = [...NESTED_FEATURE_GROUPS].join("|");
const featureBoundaryBlocks = featureNames.map((name) => {
  // Bans a deep path (@/features/<other>/<file>, or @/features/core/<x>/<file>)
  // into any feature but this one; the bare entry and the `client` second
  // entry (client components, Section 15.9) stay allowed.
  const otherFeatureDeepImport = `^@/features/(?!${escapeRegex(name)}(/|$))(?:(?:${GROUPS_PATTERN})/[^/]+|(?!(?:${GROUPS_PATTERN})/)[^/]+)/(?!client$).+`;
  return {
    files: [`${FEATURES_DIR}/${name}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...BASE_IMPORT_PATTERNS,
            COMMON_BARREL_PATTERN,
            {
              regex: otherFeatureDeepImport,
              message:
                "Import another feature through its public entry @/features/<name> - CLAUDE.md Section 15.9.",
            },
          ],
        },
      ],
    },
  };
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
});

const ignorePatterns = [
  "\\(.*\\)",
  "\\[.*\\]",
  "\\[\\.\\.\\.\\.*\\]",
  "_app",
  "_document",
  "_error",
  "_middleware",
  "_components",
  "_lib",
];

const eslintConfig = [
  // Base recommended configs
  js.configs.recommended,

  // Next.js configs
  ...compat.config({
    extends: ["next/core-web-vitals", "next/typescript", "next"],
  }),

  // Global ignores
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "dist/**",
      "coverage/**",
      "*.min.js",
      "next-env.d.ts",
      "**/*.d.ts",
      // Vendored from the ReUI registry and kept as shipped so it can be
      // upgraded from upstream; see src/shared/components/reui/README.md.
      "src/shared/components/reui/**",
      "public/**",
      ".env*",
      "*.config.js",
      "*.config.mjs",
      // Agent scratch space, incl. git worktrees checked out under
      // .claude/worktrees or top-level .worktrees. Those are full copies of the
      // repo that sit outside tsconfig's project, so linting them fails on every
      // file and blocks the pre-push hook.
      ".claude/**",
      ".worktrees/**",
      // Design-system reference bundle (standalone .jsx mockups + assets, not
      // app source). Outside tsconfig's project, so it fails the same way.
      "Onchain Suite Design System v2/**",
      // v2.7 migration reference: the standalone React/Vite dashboard and design
      // mockups we migrate the app toward (reference/v2.7). Not app source and
      // outside tsconfig's project, so linting it fails on every file.
      "reference/**",
      // Vendored redesign bundle: a generated single-file export of the site
      // redesign, compiled by SWC and typed via a sibling .d.ts. It is not
      // hand-authored source, so it's exempt from lint/filename rules; it gets
      // decomposed into real components over the phased rebuild.
      "src/features/website/onchain-suite/components/site/site-bundle.jsx",
      // PayloadCMS-owned files. These are generated or copied verbatim from
      // Payload's template and get rewritten by `generate:types` /
      // `generate:importmap`, so they satisfy neither our KEBAB_CASE filename
      // rule, simple-import-sort's grouping, nor prettier. Linting them would
      // fail the pre-push hook on every regeneration.
      "src/app/(payload)/**",
      "src/payload-types.ts",
      // Generated from openapi/swagger.json by `api:types` (openapi-typescript).
      // Not hand-authored; satisfies neither the filename rule nor prettier.
      "src/lib/api-types.ts",
      "src/migrations/**",
      // Build-time Node scripts (e.g. asset generation). Plain .mjs run with
      // node, outside tsconfig's project, so the typed parser can't lint them.
      "scripts/**",
    ],
  },

  // Main configuration for TypeScript/JavaScript files
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs}"],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: {
          jsx: true,
        },
        project: "./tsconfig.json",
        tsconfigRootDir: __dirname,
      },
      globals: {
        React: "readonly",
        NodeJS: "readonly",
        JSX: "readonly",
        console: "readonly",
        process: "readonly",
        Buffer: "readonly",
        global: "readonly",
        window: "readonly",
        document: "readonly",
      },
    },
    plugins: {
      "@typescript-eslint": typescriptPlugin,
      react: reactPlugin,
      "react-hooks": reactHooksPlugin,
      "jsx-a11y": jsxA11yPlugin,
      import: importPlugin,
      "unused-imports": unusedImportsPlugin,
      "simple-import-sort": simpleImportSortPlugin,
      prettier: prettierPlugin,
      "check-file": checkFilePlugin,
    },
    settings: {
      react: {
        version: "detect",
      },
      "import/resolver": {
        typescript: {
          project: "./tsconfig.json",
        },
        node: {
          extensions: [".js", ".jsx", ".ts", ".tsx"],
        },
      },
      next: {
        rootDir: ".",
      },
      "simple-import-sort": {
        groups: [
          // React and Next.js imports
          ["^react", "^next", "^@next"],
          // External packages
          ["^[a-zA-Z]"],
          // Internal absolute imports
          ["^@/"],
          // Type imports
          ["^.*\\u0000$"],
        ],
      },
    },
    rules: {
      // Prettier integration
      "prettier/prettier": "error",

      // === FILE NAMING ENFORCEMENT (KEBAB-CASE) ===
      "check-file/filename-naming-convention": [
        "error",
        {
          "**/*.{ts,tsx}": "KEBAB_CASE",
        },
        {
          ignoreMiddleExtensions: true,
        },
      ],

      // === ABSOLUTE IMPORTS ENFORCEMENT ===
      "import/no-relative-packages": "error",
      "import/prefer-default-export": "off",
      // Note: import/no-relative-parent-imports removed - we use @/ aliases for absolute imports

      // Import sorting and organization
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            // External packages (ascending order) including types - @ packages come first
            ["^@[a-zA-Z]", "^[a-zA-Z]"],
            // Internal (react-components in ascending order)
            ["^@/components"],
            // Internal (config, constants, hooks, lib/, server-actions, utils/, validation)
            [
              "^@/config",
              "^@/constants",
              "^@/providers",
              "^@/services",
              "^@/hooks",
              "^@/layout",
              "^@/lib",
              "^@/server",
              "^@/utils",
              "^@/validation",
            ],
            // Internal (types)
            ["^@/types"],
          ],
        },
      ],
      "simple-import-sort/exports": "error",
      "import/first": "error",
      "import/newline-after-import": "error",
      "import/no-duplicates": "error",
      "import/no-unresolved": "off",
      // Guard against importing a package that is NOT declared in package.json
      // (production deps for app code; devDeps allowed only in tests/config).
      // This catches "installed locally but never committed to package.json" at
      // lint time - the exact failure that broke a prod build (cloudinary was
      // imported by the blog but only lived in a local node_modules), before it
      // reaches a clean CI/Vercel install.
      "import/no-extraneous-dependencies": [
        "error",
        {
          devDependencies: [
            "**/*.test.{ts,tsx}",
            "**/*.spec.{ts,tsx}",
            "**/*.config.{ts,mts,cts,mjs,cjs,js}",
            "**/test/**",
            "**/tests/**",
            "eslint.config.mjs",
            "vitest.config.ts",
          ],
          optionalDependencies: false,
          peerDependencies: false,
        },
      ],
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
        },
      ],

      // TypeScript specific rules
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/prefer-nullish-coalescing": "error",
      "@typescript-eslint/prefer-optional-chain": "error",
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/prefer-as-const": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],

      // React specific rules
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react/display-name": "warn",
      "react/no-unescaped-entities": "warn",
      "react/jsx-key": "error",
      "react/jsx-no-duplicate-props": "error",
      "react/jsx-no-undef": "error",
      "react/jsx-uses-react": "off",
      "react/jsx-uses-vars": "error",
      "react/no-array-index-key": "warn",
      "react/no-danger": "warn",
      "react/no-deprecated": "error",
      "react/no-direct-mutation-state": "error",
      "react/no-unsafe": "warn",
      "react/self-closing-comp": "error",

      // React Hooks rules
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      // Accessibility rules
      "jsx-a11y/alt-text": "error",
      "jsx-a11y/anchor-has-content": "error",
      "jsx-a11y/anchor-is-valid": "error",
      "jsx-a11y/aria-props": "error",
      "jsx-a11y/aria-proptypes": "error",
      "jsx-a11y/aria-unsupported-elements": "error",
      "jsx-a11y/click-events-have-key-events": "warn",
      "jsx-a11y/heading-has-content": "error",
      "jsx-a11y/img-redundant-alt": "error",
      "jsx-a11y/no-access-key": "error",
      "jsx-a11y/role-has-required-aria-props": "error",
      "jsx-a11y/role-supports-aria-props": "error",

      // General JavaScript/TypeScript rules
      "no-console": ["warn", { allow: ["warn", "error"] }],
      // Icons (CLAUDE.md Section 5) and import paths (Section 15.8).
      "no-restricted-imports": [
        "error",
        { patterns: [...BASE_IMPORT_PATTERNS, COMMON_BARREL_PATTERN] },
      ],
      "no-debugger": "error",
      "no-alert": "warn",
      "no-duplicate-imports": "off",
      "prefer-const": "error",
      "no-var": "error",
      "object-shorthand": "error",
      "prefer-template": "error",
      "prefer-destructuring": [
        "error",
        {
          array: true,
          object: true,
        },
        {
          enforceForRenamedProperties: false,
        },
      ],

      // Code quality rules
      eqeqeq: "error",
      curly: "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
      "no-sequences": "error",
      "no-throw-literal": "error",
      "no-useless-concat": "error",
      "no-useless-escape": "error",
      "no-void": "error",
      radix: "error",

      // Performance rules
      "no-inner-declarations": "error",
      "no-loop-func": "error",
    },
  },

  // Design tokens only (CLAUDE.md Section 0, directive 7): no raw Tailwind
  // palette classes, white/black or arbitrary hex colors in components. Use the
  // semantic tokens from src/styles/globals.css; add a token when none fits.
  {
    files: ["src/**/*.tsx"],
    ignores: [
      "**/*.test.tsx",
      // Fixed colors on purpose; each is a surface that must not follow the
      // app theme.
      "src/features/website/**", // marketing site, own palette
      "src/features/forms/components/form-renderer.tsx", // renders the user's form theme
      "src/features/forms/components/form-builder.tsx", // QR code needs white
      "src/features/settings/components/two-factor-auth-modal.tsx", // QR code needs white
      "src/features/settings/components/color-picker.tsx",
      "src/features/email-editor/**", // email HTML renders on white
      "src/features/transactional/components/templates/template-preview.tsx",
      "src/features/campaigns/components/campaign-form/template-selector.tsx", // email previews
      "src/features/campaigns/components/campaign-form/in-app-message-step.tsx", // user accent colors
      "src/features/campaigns/pages/form.tsx", // Telegram/Discord chat mockups
      "src/features/audience/components/icon-cluster.tsx", // initials on computed colors
      "src/features/onboarding-flow/components/guided/illustrations/**",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...["Literal[value", "TemplateElement[value.raw"].flatMap((node) => [
          {
            selector: `${node}=/(^|[^\\w-])(bg|text|border|ring|fill|stroke|from|to|via|outline|divide|placeholder|decoration|shadow|accent|caret)-(red|green|blue|yellow|orange|amber|emerald|rose|sky|indigo|purple|violet|pink|teal|cyan|lime|slate|gray|zinc|neutral|stone)-[0-9]{2,3}(?![0-9])/]`,
            message:
              "Raw palette color. Use a semantic token (text-success, bg-muted, border-border, ...) - CLAUDE.md directive 7.",
          },
          {
            selector: `${node}=/(^|[^\\w-])(bg|text|border|ring|fill|stroke|outline|divide|from|to|via)-(white|black)(?![\\w-])/]`,
            message:
              "text-white / bg-black and friends don't follow the theme. Use primary-foreground, on-status, card, foreground, ... - CLAUDE.md directive 7.",
          },
          {
            // A color literal anywhere inside an arbitrary value: bg-[#fff],
            // shadow-[0_8px_24px_rgba(...)], bg-[linear-gradient(...#fff...)].
            selector: `${node}=/-\\[[^\\]]*(#[0-9a-fA-F]{3,8}(?![\\w-])|(rgba?|hsla?|oklch|oklab)\\()/]`,
            message:
              "Arbitrary color value. Add a token in globals.css instead - CLAUDE.md directive 7.",
          },
        ]),
      ],
    },
  },

  // Feature boundaries: one block per feature (generated above).
  ...featureBoundaryBlocks,

  // Prettier config (should be last to override conflicting rules)
  {
    files: ["src/shared/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: BASE_IMPORT_PATTERNS },
      ],
    },
  },
  prettierConfig,
];

export default eslintConfig;
