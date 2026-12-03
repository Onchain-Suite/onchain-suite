import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guard for TE-07. The root layout loads src/styles/site.css, a Tailwind build
 * that scans only the folders listed in its `@source` lines. If a marketing
 * route starts importing a component from any other folder, that component's
 * utility classes are silently missing on the website. This walks the static
 * imports of every website route and fails on any file Tailwind would not see.
 */

const ROOT = process.cwd();
const SITE_CSS = path.join(ROOT, "src/styles/site.css");

// Website entry points: the (website) route group plus the root files every
// route renders through.
const ENTRIES = [
  "src/app/(website)",
  "src/app/layout.tsx",
  "src/app/error.tsx",
  "src/app/global-error.tsx",
  "src/app/not-found.tsx",
];

// Reached by the website but render no markup of their own (services, CMS
// config, hooks, types, fonts), so Tailwind never needs to scan them.
const NO_MARKUP = [
  "payload.config.ts",
  "src/payload-types.ts",
  "src/payload",
  "src/lib",
  "src/styles",
  "src/shared/config",
  "src/shared/fonts",
  "src/shared/hooks",
  "src/shared/types",
  "src/features/notifications",
];

const EXTENSIONS = [
  "",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  "/index.ts",
  "/index.tsx",
  "/index.js",
  "/index.jsx",
];

const CODE = /\.(tsx?|jsx?)$/;
const IMPORT =
  /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;

function readAliases(): Array<[string, string]> {
  const raw = fs.readFileSync(path.join(ROOT, "tsconfig.json"), "utf8");
  const config = JSON.parse(raw.replace(/^\s*\/\/.*$/gm, "")) as {
    compilerOptions: { paths: Record<string, string[]> };
  };
  return Object.entries(config.compilerOptions.paths)
    .map(([alias, [target]]): [string, string] => [
      alias.replace(/\/\*$/, ""),
      target.replace(/\/\*$/, "").replace(/^\.\//, ""),
    ])
    .sort((a, b) => b[0].length - a[0].length);
}

function resolveImport(
  spec: string,
  from: string,
  aliases: Array<[string, string]>
): string | null {
  let base: string | null = null;
  if (spec.startsWith(".")) {
    base = path.resolve(path.dirname(from), spec);
  } else {
    const hit = aliases.find(([a]) => spec === a || spec.startsWith(`${a}/`));
    if (hit) base = path.join(ROOT, hit[1] + spec.slice(hit[0].length));
  }
  if (!base) return null;
  for (const ext of EXTENSIONS) {
    const candidate = base + ext;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function listCode(entry: string): string[] {
  const abs = path.join(ROOT, entry);
  if (!fs.statSync(abs).isDirectory()) return [abs];
  return fs
    .readdirSync(abs, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && CODE.test(d.name) && !/\.test\./.test(d.name))
    .map((d) => path.join(d.parentPath, d.name));
}

function websiteFiles(): string[] {
  const aliases = readAliases();
  const seen = new Set<string>();
  const queue = ENTRIES.flatMap(listCode);
  while (queue.length) {
    const file = queue.pop() as string;
    if (seen.has(file) || !CODE.test(file)) continue;
    seen.add(file);
    const src = fs.readFileSync(file, "utf8");
    for (const m of src.matchAll(IMPORT)) {
      const next = resolveImport(m[1] ?? m[2] ?? m[3], file, aliases);
      if (next && !seen.has(next)) queue.push(next);
    }
  }
  return [...seen].map((f) => path.relative(ROOT, f));
}

function siteSources(): string[] {
  const css = fs.readFileSync(SITE_CSS, "utf8");
  return [...css.matchAll(/^@source\s+"([^"]+)";/gm)].map((m) =>
    path.relative(ROOT, path.resolve(path.dirname(SITE_CSS), m[1]))
  );
}

const within = (file: string, dir: string) =>
  file === dir || file.startsWith(`${dir}/`);

// A quoted string holding something shaped like a Tailwind utility.
const CLASS_STRING =
  /["'`][^"'`\n]*\b(?:bg|text|border|rounded|flex|grid|gap|items|justify|p[xytrbl]?|m[xytrbl]?|w|h)-[a-z0-9[]/;

// Components (.tsx/.jsx) always count. A plain .ts/.js module (a service,
// contract or util pulled in by a scanned hook) only matters to Tailwind if it
// carries class strings itself.
function mayHoldClasses(file: string): boolean {
  if (/\.(tsx|jsx)$/.test(file)) return true;
  return CLASS_STRING.test(fs.readFileSync(path.join(ROOT, file), "utf8"));
}

// Route folders that render the app, not the marketing site: each must load the
// full build (app.css) from its own layout, or its screens lose utilities.
const NOT_APP = new Set(["(website)", "(payload)", "api"]);

function appRouteFolders(): string[] {
  const app = path.join(ROOT, "src/app");
  return fs
    .readdirSync(app, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !NOT_APP.has(d.name))
    .map((d) => d.name)
    .filter((name) =>
      // Route handlers only (robots.txt, llms.txt): no pages, no CSS.
      fs
        .readdirSync(path.join(app, name), { recursive: true })
        .some((f) => String(f).endsWith("page.tsx"))
    );
}

describe("site.css @source coverage", () => {
  const sources = siteSources();
  const files = websiteFiles();

  it("finds the website routes and the site.css sources", () => {
    expect(sources).toContain("src/features/website/onchain-suite");
    expect(files).toContain("src/app/(website)/page.tsx");
    expect(files.length).toBeGreaterThan(100);
  });

  it("scans every file a website route imports", () => {
    const missed = files.filter(
      (f) =>
        !sources.some((s) => within(f, s)) &&
        !NO_MARKUP.some((d) => within(f, d)) &&
        mayHoldClasses(f)
    );
    // Add the folder to src/styles/site.css (or, if it renders no markup, to
    // NO_MARKUP above).
    expect(missed).toEqual([]);
  });

  it("points every @source at something that exists", () => {
    for (const s of sources)
      expect(fs.existsSync(path.join(ROOT, s))).toBe(true);
  });
});

describe("app.css on app routes", () => {
  it("loads the full build from every app route folder's layout", () => {
    const folders = appRouteFolders();
    expect(folders).toContain("(dashboard)");
    const missing = folders.filter((name) => {
      const layout = path.join(ROOT, "src/app", name, "layout.tsx");
      return (
        !fs.existsSync(layout) ||
        !fs.readFileSync(layout, "utf8").includes('import "@/styles/app.css"')
      );
    });
    // Add a layout.tsx importing "@/styles/app.css" (see src/app/billing).
    expect(missing).toEqual([]);
  });
});
