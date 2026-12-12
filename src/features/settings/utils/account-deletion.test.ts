import { describe, expect, it } from "vitest";

import {
  deleteAccountErrorMessage,
  extractErrorCode,
  workspaceNames,
} from "./account-deletion";
import { DELETE_ACCOUNT_COPY } from "@/settings/constants/danger-zone";

const axiosError = (data: unknown) =>
  Object.assign(new Error("x"), { response: { data } });

describe("extractErrorCode", () => {
  it("reads a top-level code or errorCode", () => {
    expect(extractErrorCode(axiosError({ code: "A" }))).toBe("A");
    expect(extractErrorCode(axiosError({ errorCode: "B" }))).toBe("B");
  });

  it("reads a nested error.code", () => {
    expect(extractErrorCode(axiosError({ error: { code: "C" } }))).toBe("C");
  });

  it("returns an empty string for missing, malformed or non-string codes", () => {
    expect(extractErrorCode(new Error("plain"))).toBe("");
    expect(extractErrorCode(axiosError(null))).toBe("");
    expect(extractErrorCode(axiosError("text"))).toBe("");
    expect(extractErrorCode(axiosError({ code: 400 }))).toBe("");
    expect(extractErrorCode({})).toBe("");
  });
});

describe("deleteAccountErrorMessage", () => {
  it("explains the ownership transfer for the error code", () => {
    expect(
      deleteAccountErrorMessage(
        axiosError({ error: { code: "TRANSFER_OWNERSHIP_REQUIRED" } })
      )
    ).toBe(DELETE_ACCOUNT_COPY.transferOwnership);
  });

  it("explains the ownership transfer for the message fragment", () => {
    expect(
      deleteAccountErrorMessage(new Error("400 TRANSFER_OWNERSHIP_REQUIRED"))
    ).toBe(DELETE_ACCOUNT_COPY.transferOwnership);
  });

  it("uses an Error's own message otherwise", () => {
    expect(deleteAccountErrorMessage(new Error("Boom"))).toBe("Boom");
  });

  it("falls back for non-Error rejections", () => {
    expect(deleteAccountErrorMessage("nope")).toBe(DELETE_ACCOUNT_COPY.failed);
    expect(deleteAccountErrorMessage({})).toBe(DELETE_ACCOUNT_COPY.failed);
  });
});

describe("workspaceNames", () => {
  it("returns nothing without organizations", () => {
    expect(workspaceNames(undefined)).toEqual([]);
    expect(workspaceNames([])).toEqual([]);
  });

  it("trims names and skips blank, missing and null ones", () => {
    expect(
      workspaceNames([
        { id: "1", name: "  Acme  " },
        { id: "2", name: "   " },
        { id: "3" },
        { id: "4", name: null },
        { id: "5", name: "Beta" },
      ])
    ).toEqual([
      { id: "1", name: "Acme" },
      { id: "5", name: "Beta" },
    ]);
  });
});
