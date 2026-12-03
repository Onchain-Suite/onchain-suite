import { describe, expect, it } from "vitest";

import { emptyKeys, parseEnv, planEnv } from "./setup-env.mjs";

const EXAMPLE = [
  "# Header for the whole file.",
  "",
  "# Backend API base.",
  "BACKEND_URL=http://localhost:8080/api/v1",
  "",
  "# Optional key.",
  "# Leave empty locally.",
  "BACKEND_API_KEY=",
  "",
  "# Payload secret.",
  "PAYLOAD_SECRET=dev-only-secret-change-me",
  "",
].join("\n");

describe("parseEnv", () => {
  it("reads keys with the comment block directly above them", () => {
    const entries = parseEnv(EXAMPLE);
    expect(entries.map((e) => e.key)).toEqual([
      "BACKEND_URL",
      "BACKEND_API_KEY",
      "PAYLOAD_SECRET",
    ]);
    expect(entries[1].comments).toEqual([
      "# Optional key.",
      "# Leave empty locally.",
    ]);
  });

  it("ignores commented-out keys and accepts export and CRLF", () => {
    const entries = parseEnv("# OLD_KEY=1\r\nexport NEW_KEY=2\r\n");
    expect(entries.map((e) => e.key)).toEqual(["NEW_KEY"]);
  });
});

describe("planEnv", () => {
  it("creates the file from the example when none exists", () => {
    const plan = planEnv(EXAMPLE, null, false);
    expect(plan.created).toBe(true);
    expect(plan.content).toBe(EXAMPLE);
    expect(plan.added).toEqual([
      "BACKEND_URL",
      "BACKEND_API_KEY",
      "PAYLOAD_SECRET",
    ]);
  });

  it("generates a unique PAYLOAD_SECRET instead of the placeholder", () => {
    const a = planEnv(EXAMPLE, null).content;
    const b = planEnv(EXAMPLE, null).content;
    expect(a).not.toContain("dev-only-secret-change-me");
    expect(a).toMatch(/^PAYLOAD_SECRET=[0-9a-f]{64}$/m);
    expect(a).not.toBe(b);
  });

  it("appends only missing keys, with their comments, and keeps existing values", () => {
    const current =
      "BACKEND_URL=https://api.example.test/api/v1\nPAYLOAD_SECRET=mine";
    const plan = planEnv(EXAMPLE, current, false);
    expect(plan.added).toEqual(["BACKEND_API_KEY"]);
    expect(plan.content.startsWith(`${current}\n`)).toBe(true);
    expect(plan.content).toContain(
      "# Optional key.\n# Leave empty locally.\nBACKEND_API_KEY="
    );
    expect(plan.content).toContain("PAYLOAD_SECRET=mine");
    expect(plan.content).not.toContain("dev-only-secret-change-me");
  });

  it("treats a key set to an empty value as present", () => {
    const current = "BACKEND_URL=\nBACKEND_API_KEY=\nPAYLOAD_SECRET=x\n";
    const plan = planEnv(EXAMPLE, current, false);
    expect(plan.added).toEqual([]);
    expect(plan.content).toBe(current);
  });
});

describe("emptyKeys", () => {
  it("lists keys with blank or empty-quoted values", () => {
    expect(emptyKeys('A=\nB=""\nC=1\n')).toEqual(["A", "B"]);
  });
});
