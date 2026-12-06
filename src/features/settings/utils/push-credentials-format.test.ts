import { afterEach, describe, expect, it, vi } from "vitest";

import {
  apnsDraftFromCredential,
  apnsSummary,
  buildApnsInput,
  fcmSummary,
  isApnsDraftValid,
  parseFcmServiceAccount,
  readFileAsText,
} from "./push-credentials-format";
import type { PushCredential } from "@/settings/push-credentials.service";

const cred = (
  provider: "apns" | "fcm",
  config: Record<string, unknown>
): PushCredential => ({
  provider,
  config: config as PushCredential["config"],
  fingerprint: "fp",
  verified: true,
  verifiedAt: null,
  lastError: null,
  updatedAt: "",
});

const draft = {
  privateKey: " KEY ",
  keyId: " ABC1234567 ",
  teamId: "DEF8901234",
  bundleId: " com.x.app ",
  sandbox: true,
};

describe("apns draft", () => {
  it("prefills ids from an existing credential, never the key", () => {
    expect(
      apnsDraftFromCredential(
        cred("apns", { keyId: "K", teamId: "T", bundleId: "B", sandbox: true })
      )
    ).toEqual({
      privateKey: "",
      keyId: "K",
      teamId: "T",
      bundleId: "B",
      sandbox: true,
    });
    expect(apnsDraftFromCredential(null).keyId).toBe("");
  });

  it("validates ids and trims the payload", () => {
    expect(isApnsDraftValid(draft)).toBe(true);
    expect(isApnsDraftValid({ ...draft, keyId: "short" })).toBe(false);
    expect(isApnsDraftValid({ ...draft, privateKey: "  " })).toBe(false);
    expect(isApnsDraftValid({ ...draft, bundleId: "" })).toBe(false);
    expect(buildApnsInput(draft)).toEqual({
      privateKey: "KEY",
      keyId: "ABC1234567",
      teamId: "DEF8901234",
      bundleId: "com.x.app",
      sandbox: true,
    });
  });
});

describe("parseFcmServiceAccount", () => {
  it("rejects bad JSON and missing fields", () => {
    expect(parseFcmServiceAccount("nope")).toEqual({
      ok: false,
      reason: "invalidJson",
    });
    expect(parseFcmServiceAccount('{"project_id":"p"}')).toEqual({
      ok: false,
      reason: "missingFields",
    });
  });

  it("accepts a complete service account", () => {
    const json = '{"project_id":"p","client_email":"e","private_key":"k"}';
    expect(parseFcmServiceAccount(json)).toEqual({
      ok: true,
      serviceAccount: JSON.parse(json),
    });
  });
});

describe("summaries", () => {
  it("summarises apns and fcm configs", () => {
    expect(apnsSummary(null)).toBeNull();
    expect(apnsSummary(cred("apns", { bundleId: "b", sandbox: true }))).toBe(
      "b · Sandbox"
    );
    expect(apnsSummary(cred("apns", {}))).toBe("Production");
    expect(fcmSummary(cred("fcm", { clientEmail: "e" }))).toBe("e");
    expect(fcmSummary(cred("fcm", { projectId: "p", clientEmail: "e" }))).toBe(
      "p"
    );
  });
});

describe("isApnsDraftValid boundaries", () => {
  it.each([
    ["9 chars", "ABC123456"],
    ["11 chars", "ABC12345678"],
    ["symbol inside", "ABC123456!"],
    ["inner space", "ABC 234567"],
    ["empty", ""],
  ])("rejects a key id with %s", (_label, keyId) => {
    expect(isApnsDraftValid({ ...draft, keyId })).toBe(false);
    expect(isApnsDraftValid({ ...draft, teamId: keyId })).toBe(false);
  });

  it("accepts exactly 10 chars after trimming", () => {
    expect(isApnsDraftValid({ ...draft, teamId: "  ABCDEFGHIJ  " })).toBe(true);
  });

  it("rejects an all-blank draft and a whitespace-only bundle id", () => {
    expect(
      isApnsDraftValid({
        privateKey: "",
        keyId: "",
        teamId: "",
        bundleId: "",
        sandbox: false,
      })
    ).toBe(false);
    expect(isApnsDraftValid({ ...draft, bundleId: "   " })).toBe(false);
  });
});

describe("apnsDraftFromCredential edge cases", () => {
  it("defaults every field for a missing or empty config", () => {
    const empty = {
      privateKey: "",
      keyId: "",
      teamId: "",
      bundleId: "",
      sandbox: false,
    };
    expect(apnsDraftFromCredential(null)).toEqual(empty);
    expect(apnsDraftFromCredential(cred("apns", {}))).toEqual(empty);
  });
});

describe("parseFcmServiceAccount malformed input", () => {
  it.each([
    ["empty string", ""],
    ["whitespace", "   "],
    ["truncated", '{"project_id":"p"'],
    ["a .p8 key pasted by mistake", "-----BEGIN PRIVATE KEY-----\nabc"],
  ])("flags %s as invalid JSON", (_label, input) => {
    expect(parseFcmServiceAccount(input)).toEqual({
      ok: false,
      reason: "invalidJson",
    });
  });

  it.each([
    ["null", "null"],
    ["a number", "5"],
    ["a string", '"x"'],
    ["an array", "[]"],
    ["an empty object", "{}"],
    [
      "empty-string fields",
      '{"project_id":"","client_email":"e","private_key":"k"}',
    ],
    ["a missing private_key", '{"project_id":"p","client_email":"e"}'],
    ["a missing client_email", '{"project_id":"p","private_key":"k"}'],
  ])("flags %s as missing fields without throwing", (_label, input) => {
    expect(parseFcmServiceAccount(input)).toEqual({
      ok: false,
      reason: "missingFields",
    });
  });

  it("keeps extra fields for the backend to extract", () => {
    const json =
      '{"type":"service_account","project_id":"p","client_email":"e","private_key":"k"}';
    const res = parseFcmServiceAccount(json);
    expect(res.ok && res.serviceAccount.type).toBe("service_account");
  });
});

describe("summary edge cases", () => {
  it("returns null when nothing is known (rendered as no summary)", () => {
    expect(fcmSummary(cred("fcm", {}))).toBeNull();
    expect(fcmSummary(null)).toBeNull();
  });
  it("drops an empty bundle id", () => {
    expect(apnsSummary(cred("apns", { bundleId: "" }))).toBe("Production");
  });
});

describe("readFileAsText", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads file text, and an empty file as an empty string", async () => {
    expect(await readFileAsText(new File(["abc"], "k.p8"))).toBe("abc");
    expect(await readFileAsText(new File([], "empty.p8"))).toBe("");
  });

  it("rejects with a friendly error when the reader fails", async () => {
    class FailingReader {
      onerror: (() => void) | null = null;
      onload: (() => void) | null = null;
      readAsText() {
        queueMicrotask(() => this.onerror?.());
      }
    }
    vi.stubGlobal("FileReader", FailingReader);
    await expect(readFileAsText(new File(["x"], "k.p8"))).rejects.toThrow(
      "Couldn't read that file."
    );
  });
});
