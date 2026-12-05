// Runs the real oxlint binary on fixtures, so the rule is checked against the
// AST oxlint actually builds (parent links, TS node names), not a hand-made one.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const OXLINT = resolve("node_modules/.bin/oxlint");
const PLUGIN = resolve("tools/oxlint-plugin-onchain/index.mjs");
const dir = mkdtempSync(join(tmpdir(), "no-inline-object-types-"));
writeFileSync(
  join(dir, "config.json"),
  JSON.stringify({
    jsPlugins: [PLUGIN],
    rules: { "onchain/no-inline-object-types": "error" },
  })
);

afterAll(() => rmSync(dir, { recursive: true, force: true }));

let n = 0;
const lint = (code) => {
  const file = join(dir, `case-${n++}.tsx`);
  writeFileSync(file, code);
  const out = spawnSync(
    OXLINT,
    ["-c", join(dir, "config.json"), "--format", "unix", file],
    {
      encoding: "utf8",
    }
  );
  return (out.stdout.match(/onchain\(no-inline-object-types\)/g) ?? []).length;
};

describe("onchain/no-inline-object-types", () => {
  it("flags inline props on a component", () => {
    expect(
      lint(
        "export function Row({ a, b }: { a: string; b: number }) { return a + b; }"
      )
    ).toBe(1);
  });

  it("flags inline params on arrow functions and defaults", () => {
    expect(lint("export const f = (p: { a: string; b: number }) => p;")).toBe(
      1
    );
    expect(
      lint(
        "export const f = ({ a }: { a: string; b?: number } = { a: '' }) => a;"
      )
    ).toBe(1);
  });

  it("flags inline return types", () => {
    expect(
      lint(
        "export function useX(): { a: string; b: number } { return { a: '', b: 1 }; }"
      )
    ).toBe(1);
  });

  it("flags inline generic arguments and array forms", () => {
    expect(lint("export const xs: Array<{ a: string; b: number }> = [];")).toBe(
      1
    );
    expect(
      lint(
        "export async function g(): Promise<{ a: 1; b: 2 }> { return { a: 1, b: 2 }; }"
      )
    ).toBe(1);
    expect(
      lint("export const f = (rows: { a: string; b: number }[]) => rows;")
    ).toBe(1);
  });

  it("allows a one-member literal (trivial callback parameter)", () => {
    expect(lint("export const f = (p: { id: string }) => p.id;")).toBe(0);
  });

  it("allows named interfaces and object types inside declarations", () => {
    expect(
      lint(
        "interface RowProps { a: string; b: number }\n" +
          "export function Row({ a }: RowProps) { return a; }\n" +
          "export interface Wrap { inner: { a: string; b: number } }"
      )
    ).toBe(0);
  });
});
