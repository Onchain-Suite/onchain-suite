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
// `import type` / `export type` are erased at compile time and render nothing,
// so they are not followed.
const IMPORT =
  /(?:import|export)\s(?!type\s)[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;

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

// What Tailwind would need to see in a file: markup (a .tsx/.jsx file), a
// className, or a string that reads like utility classes ("bg-", "px-", ...).
// A service, contract or util with none of these renders nothing, so an
// unscanned one costs no styles. On staging the root providers' command
// palette reaches dozens of those.
const CLASS_LIKE =
  /className|["'`][^"'`\n]*\b(?:bg|text|px|py|p|m|mx|my|mt|mb|flex|grid|gap|border|rounded|w|h|size|font|items|justify)-[a-z0-9]/;
const mayHoldClasses = (file: string) =>
  /\.(tsx|jsx)$/.test(file) ||
  CLASS_LIKE.test(fs.readFileSync(path.join(ROOT, file), "utf8"));

describe("site.css @source coverage", () => {
  const sources = siteSources();
  const files = websiteFiles();

  it("finds the website routes and the site.css sources", () => {
    expect(sources).toContain("src/features/website");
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

/**
 * The other half of TE-07: every app route outside the marketing site must
 * load the full build (src/styles/app.css) from its own layout, or its app
 * components render with only the marketing utilities. /d (published
 * dashboards) was missed this way when the split reached staging.
 */
const NOT_APP = new Set(["(website)", "(payload)", "api"]);

/** A folder with a page somewhere under it; route-only folders (llms.txt) have none. */
function hasPage(dir: string): boolean {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .some((e) =>
      e.isDirectory()
        ? hasPage(path.join(dir, e.name))
        : /^page\.(tsx|ts|jsx|js)$/.test(e.name)
    );
}

describe("app routes load the full Tailwind build", () => {
  it("gives every top-level app route a layout that imports app.css", () => {
    const appDir = path.join(ROOT, "src/app");
    const routes = fs
      .readdirSync(appDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !NOT_APP.has(d.name))
      .map((d) => d.name)
      .filter((r) => hasPage(path.join(appDir, r)));
    const missing = routes.filter((r) => {
      const layout = ["layout.tsx", "layout.ts", "layout.jsx"]
        .map((f) => path.join(appDir, r, f))
        .find((f) => fs.existsSync(f));
      return (
        !layout ||
        !/import\s+["']@\/styles\/app\.css["']/.test(
          fs.readFileSync(layout, "utf8")
        )
      );
    });
    // Add src/app/<route>/layout.tsx importing "@/styles/app.css", or, for a
    // route group that is not the app, add it to NOT_APP above.
    expect(missing).toEqual([]);
  });
});
