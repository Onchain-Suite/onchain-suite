// Guards against importing a package that is NOT declared in package.json
// (production deps for app code; devDependencies only in tests/config). This
// catches "installed locally but never committed to package.json" at lint
// time, before it reaches a clean CI/Vercel install (the cloudinary incident).

import { existsSync, readFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join } from "node:path";

const BUILTINS = new Set(builtinModules);
const DEV_FILE =
  /(\.(test|spec)\.[cm]?[jt]sx?$|\.config\.[cm]?[jt]s$|[\\/]tests?[\\/]|[\\/]tools[\\/]|[\\/]scripts[\\/])/;

const packageJsonCache = new Map();

const findPackageJson = (filename) => {
  let dir = dirname(filename);
  for (;;) {
    const candidate = join(dir, "package.json");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
};

const loadDeps = (filename) => {
  const file = findPackageJson(filename);
  if (!file) return null;
  if (!packageJsonCache.has(file)) {
    const pkg = JSON.parse(readFileSync(file, "utf8"));
    packageJsonCache.set(file, {
      prod: new Set([
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.peerDependencies ?? {}),
        ...Object.keys(pkg.optionalDependencies ?? {}),
      ]),
      dev: new Set(Object.keys(pkg.devDependencies ?? {})),
    });
  }
  return packageJsonCache.get(file);
};

// "@scope/pkg/deep" -> "@scope/pkg"; "pkg/deep" -> "pkg"; null for non-packages.
export const packageNameOf = (specifier) => {
  if (
    specifier.startsWith(".") ||
    specifier.startsWith("/") ||
    specifier.startsWith("@/") ||
    specifier.startsWith("@payload-config") ||
    specifier.startsWith("node:") ||
    specifier.startsWith("bun:") ||
    specifier.startsWith("virtual:")
  ) {
    return null;
  }
  const parts = specifier.split("/");
  const name = specifier.startsWith("@")
    ? parts.slice(0, 2).join("/")
    : parts[0];
  return BUILTINS.has(name) ? null : name;
};

export const noExtraneousDependencies = {
  meta: { type: "problem", schema: [] },
  create(context) {
    const filename = context.filename ?? context.getFilename();
    const deps = loadDeps(filename);
    if (!deps) return {};
    const devAllowed = DEV_FILE.test(filename);
    const check = (node) => {
      const { source } = node;
      if (!source || typeof source.value !== "string") return;
      // `import type` has no runtime cost, so devDependencies are fine.
      const typeOnly = node.importKind === "type" || node.exportKind === "type";
      const name = packageNameOf(source.value);
      if (!name || deps.prod.has(name)) return;
      if ((devAllowed || typeOnly) && deps.dev.has(name)) return;
      context.report({
        node: source,
        message: deps.dev.has(name)
          ? `'${name}' is only a devDependency; list it in dependencies to use it in app code.`
          : `'${name}' should be listed in the project's dependencies.`,
      });
    };
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};
