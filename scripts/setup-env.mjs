/**
 * Local env bootstrap: makes sure your env file has every key `.env.example`
 * declares, without touching a value you already set.
 *
 *   bun run env:setup                  # writes .env (the file .env.example says to use)
 *   bun run env:setup --file .env.local
 *   bun run env:setup --dry-run        # show what would change, write nothing
 *
 * - No env file yet: it is created from `.env.example`, comments included.
 * - Env file exists: only the MISSING keys are appended, each with the comment
 *   block that documents it in `.env.example`. Existing lines, values, order
 *   and comments are left exactly as they are.
 * - `PAYLOAD_SECRET` gets a fresh random value instead of the shared
 *   placeholder, so no two machines run with the same secret.
 * - Only key NAMES are printed, never values, so the output is safe to paste.
 *
 * `.env.example` is the single source of truth: to make a new variable part of
 * local setup, add it there (uncommented). Production env lives in Vercel, not
 * in any file (CLAUDE.md §0.6).
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const KEY_LINE = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/;

/** Keys whose example value is a placeholder that must be unique per machine. */
const GENERATED = {
  PAYLOAD_SECRET: () => randomBytes(32).toString("hex"),
};

/**
 * Splits an env file into its active entries. Each entry carries the comment
 * lines directly above it (up to the previous blank line or entry), so an
 * appended key arrives with its documentation.
 */
export function parseEnv(text) {
  const entries = [];
  let comments = [];
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const match = KEY_LINE.exec(line);
    if (match) {
      entries.push({ key: match[1], value: match[2].trim(), line, comments });
      comments = [];
    } else if (line.trim().startsWith("#")) {
      comments.push(line);
    } else {
      comments = [];
    }
  }
  return entries;
}

const valueFor = (entry, generate) =>
  generate && GENERATED[entry.key]
    ? `${entry.key}=${GENERATED[entry.key]()}`
    : entry.line.trim();

/**
 * Pure planner: given the example and the current env file (or null when it
 * does not exist), returns the full new file text and the keys it adds.
 * `generate` is injectable so tests stay deterministic.
 */
export function planEnv(exampleText, currentText, generate = true) {
  const example = parseEnv(exampleText);

  if (currentText === null) {
    const added = example.map((e) => e.key);
    const lines = exampleText.replace(/\r\n/g, "\n").split("\n");
    const content = lines
      .map((line) => {
        const match = KEY_LINE.exec(line);
        return match && generate && GENERATED[match[1]]
          ? `${match[1]}=${GENERATED[match[1]]()}`
          : line;
      })
      .join("\n");
    return { content, added, created: true };
  }

  const present = new Set(parseEnv(currentText).map((e) => e.key));
  const missing = example.filter((e) => !present.has(e.key));
  if (missing.length === 0) {
    return { content: currentText, added: [], created: false };
  }

  const blocks = missing.map((e) =>
    [...e.comments, valueFor(e, generate)].join("\n")
  );
  const base = currentText.endsWith("\n") ? currentText : `${currentText}\n`;
  const content = `${base}\n# --- Added by scripts/setup-env.mjs from .env.example ---\n${blocks.join("\n\n")}\n`;
  return { content, added: missing.map((e) => e.key), created: false };
}

/** Keys that are present but blank, for the end-of-run reminder. */
export function emptyKeys(text) {
  return parseEnv(text)
    .filter((e) => e.value === "" || e.value === '""' || e.value === "''")
    .map((e) => e.key);
}

function parseArgs(argv) {
  const args = { file: ".env", dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--dry-run") args.dryRun = true;
    else if (argv[i] === "--file") args.file = argv[++i];
    else if (argv[i].startsWith("--file=")) args.file = argv[i].slice(7);
    else {
      console.error(`[env:setup] Unknown argument: ${argv[i]}`);
      process.exit(1);
    }
  }
  if (!args.file) {
    console.error("[env:setup] --file needs a path, e.g. --file .env.local");
    process.exit(1);
  }
  return args;
}

function main() {
  const root = process.cwd();
  const { file, dryRun } = parseArgs(process.argv.slice(2));
  const examplePath = path.join(root, ".env.example");
  const targetPath = path.resolve(root, file);

  if (!existsSync(examplePath)) {
    console.error(
      "[env:setup] .env.example not found. Run this from the repo root."
    );
    process.exit(1);
  }

  const exampleText = readFileSync(examplePath, "utf8");
  const currentText = existsSync(targetPath)
    ? readFileSync(targetPath, "utf8")
    : null;
  const { content, added, created } = planEnv(exampleText, currentText);
  const rel = path.relative(root, targetPath) || file;

  if (created) {
    console.log(
      `[env:setup] ${rel} does not exist; ${dryRun ? "would create" : "creating"} it from .env.example (${added.length} keys).`
    );
  } else if (added.length === 0) {
    console.log(
      `[env:setup] ${rel} already has every key in .env.example. Nothing to do.`
    );
  } else {
    console.log(
      `[env:setup] ${dryRun ? "Would add" : "Adding"} ${added.length} missing key(s) to ${rel}:`
    );
    for (const key of added) console.log(`  + ${key}`);
  }

  if (!dryRun && (created || added.length > 0)) {
    // 0600: the file holds secrets; keep it readable by you only.
    writeFileSync(targetPath, content, { mode: 0o600 });
  }

  const blank = emptyKeys(content);
  if (blank.length > 0) {
    console.log(
      `\n[env:setup] Left blank (optional locally, see .env.example for what each enables):`
    );
    for (const key of blank) console.log(`  - ${key}`);
  }

  if (
    path.basename(targetPath) === ".env" &&
    existsSync(path.join(root, ".env.local"))
  ) {
    console.log(
      "\n[env:setup] Note: .env.local exists and overrides .env for any key it also sets."
    );
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
