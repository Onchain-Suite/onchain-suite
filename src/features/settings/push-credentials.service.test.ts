import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  explainPushError,
  pushCredentialsKeys,
  pushCredentialsQueries,
  pushCredentialsService as service,
} from "./push-credentials.service";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: { request } }));

const HEADERS = { "x-org-id": "org_1", "x-onchain-silent-error": "1" };

const rawApns = {
  provider: "apns",
  config: { keyId: "K1", teamId: "T1", bundleId: "com.x", sandbox: true },
  fingerprint: "abc123",
  verified: true,
  verifiedAt: "2026-01-01T00:00:00Z",
  lastError: null,
  updatedAt: "2026-01-02T00:00:00Z",
};

const apnsInput = {
  privateKey: "-----BEGIN PRIVATE KEY-----",
  keyId: "K1",
  teamId: "T1",
  bundleId: "com.x",
  sandbox: true,
};

const clearCookie = () => {
  document.cookie = "onchain.selectedOrgId=; max-age=0; path=/";
};

beforeEach(() => {
  request.mockReset();
  clearCookie();
});

describe("push credentials service: list", () => {
  it("gets the credentials with the org header and unwraps a credentials array", async () => {
    request.mockResolvedValue({
      data: { success: true, data: { credentials: [rawApns] } },
    });
    const list = await service.list("org_1");
    expect(request).toHaveBeenCalledWith({
      method: "GET",
      url: "/organization/push-credentials",
      headers: HEADERS,
    });
    expect(list).toEqual([
      {
        provider: "apns",
        config: rawApns.config,
        fingerprint: "abc123",
        verified: true,
        verifiedAt: "2026-01-01T00:00:00Z",
        lastError: null,
        updatedAt: "2026-01-02T00:00:00Z",
      },
    ]);
  });

  it("accepts a bare array, a single credential and a credential wrapper", async () => {
    request.mockResolvedValue({ data: { data: [rawApns] } });
    expect(await service.list("org_1")).toHaveLength(1);
    request.mockResolvedValue({ data: { data: rawApns } });
    expect(await service.list("org_1")).toHaveLength(1);
    request.mockResolvedValue({ data: { data: { credential: rawApns } } });
    expect(await service.list("org_1")).toHaveLength(1);
    request.mockResolvedValue({ data: [rawApns] });
    expect(await service.list("org_1")).toHaveLength(1);
  });

  it("coerces missing fields to safe defaults and any non-fcm provider to apns", async () => {
    request.mockResolvedValue({
      data: {
        data: [
          { provider: "fcm", verified: "yes", lastError: "", config: "bad" },
          { provider: "other" },
          null,
        ],
      },
    });
    const list = await service.list("org_1");
    expect(list).toEqual([
      {
        provider: "fcm",
        config: {},
        fingerprint: "",
        verified: false,
        verifiedAt: null,
        lastError: null,
        updatedAt: "",
      },
      {
        provider: "apns",
        config: {},
        fingerprint: "",
        verified: false,
        verifiedAt: null,
        lastError: null,
        updatedAt: "",
      },
    ]);
  });

  it("returns an empty list for a null, empty or unrecognised envelope", async () => {
    request.mockResolvedValue({ data: { success: true, data: null } });
    expect(await service.list("org_1")).toEqual([]);
    request.mockResolvedValue({ data: {} });
    expect(await service.list("org_1")).toEqual([]);
    request.mockResolvedValue({ data: undefined });
    expect(await service.list("org_1")).toEqual([]);
    request.mockResolvedValue({ data: { data: { unrelated: true } } });
    expect(await service.list("org_1")).toEqual([]);
  });

  it("uses the selected-org cookie when no org id is passed", async () => {
    document.cookie = "onchain.selectedOrgId=cookie_org; path=/";
    request.mockResolvedValue({ data: { data: [] } });
    await service.list();
    expect(request.mock.calls[0][0].headers).toEqual({
      "x-org-id": "cookie_org",
      "x-onchain-silent-error": "1",
    });
  });

  it("omits the org header when no org is known", async () => {
    request.mockResolvedValue({ data: { data: [] } });
    await service.list();
    expect(request.mock.calls[0][0].headers).toEqual({
      "x-onchain-silent-error": "1",
    });
  });
});

describe("push credentials service: updateApns", () => {
  it("puts the input as the body and returns the saved credential", async () => {
    request.mockResolvedValue({ data: { success: true, data: rawApns } });
    const cred = await service.updateApns(apnsInput, "org_1");
    expect(request).toHaveBeenCalledWith({
      method: "PUT",
      url: "/organization/push-credentials/apns",
      data: apnsInput,
      headers: HEADERS,
    });
    expect(cred.verified).toBe(true);
    expect(cred.fingerprint).toBe("abc123");
  });

  it("keeps a saved but unverified credential and its last error", async () => {
    request.mockResolvedValue({
      data: {
        data: {
          ...rawApns,
          verified: false,
          lastError: "InvalidProviderToken",
        },
      },
    });
    const cred = await service.updateApns(apnsInput, "org_1");
    expect(cred.verified).toBe(false);
    expect(cred.lastError).toBe("InvalidProviderToken");
  });

  it("falls back to a local unverified credential built from the input when the body is empty", async () => {
    const fallback = {
      provider: "apns",
      config: { keyId: "K1", teamId: "T1", bundleId: "com.x", sandbox: true },
      fingerprint: "",
      verified: false,
      verifiedAt: null,
      lastError: null,
      updatedAt: "",
    };
    request.mockResolvedValue({ data: { success: true, data: null } });
    expect(await service.updateApns(apnsInput, "org_1")).toEqual(fallback);
    request.mockResolvedValue({ data: undefined });
    expect(await service.updateApns(apnsInput, "org_1")).toEqual(fallback);
  });

  it("never echoes the private key in the fallback", async () => {
    request.mockResolvedValue({ data: { data: null } });
    const cred = await service.updateApns(apnsInput, "org_1");
    expect(JSON.stringify(cred)).not.toContain("BEGIN PRIVATE KEY");
  });
});

describe("push credentials service: updateFcm", () => {
  const serviceAccount = {
    project_id: "proj-1",
    client_email: "svc@proj-1.iam.gserviceaccount.com",
    private_key: "secret",
  };

  it("puts the service account JSON as the body", async () => {
    request.mockResolvedValue({
      data: { data: { ...rawApns, provider: "fcm", config: {} } },
    });
    const cred = await service.updateFcm(serviceAccount, "org_1");
    expect(request).toHaveBeenCalledWith({
      method: "PUT",
      url: "/organization/push-credentials/fcm",
      data: serviceAccount,
      headers: HEADERS,
    });
    expect(cred.provider).toBe("fcm");
  });

  it("falls back to project id and client email from the service account", async () => {
    request.mockResolvedValue({ data: { data: null } });
    expect(await service.updateFcm(serviceAccount, "org_1")).toEqual({
      provider: "fcm",
      config: {
        projectId: "proj-1",
        clientEmail: "svc@proj-1.iam.gserviceaccount.com",
      },
      fingerprint: "",
      verified: false,
      verifiedAt: null,
      lastError: null,
      updatedAt: "",
    });
  });

  it("falls back to empty strings when the service account lacks the fields", async () => {
    request.mockResolvedValue({ data: {} });
    const cred = await service.updateFcm({}, "org_1");
    expect(cred.config).toEqual({ projectId: "", clientEmail: "" });
  });
});

describe("push credentials service: remove", () => {
  it("deletes the provider and resolves to undefined", async () => {
    request.mockResolvedValue({ data: { success: true, data: { ok: 1 } } });
    await expect(service.remove("fcm", "org_1")).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledWith({
      method: "DELETE",
      url: "/organization/push-credentials/fcm",
      headers: HEADERS,
    });
    await service.remove("apns", "org_1");
    expect(request.mock.calls[1][0].url).toBe(
      "/organization/push-credentials/apns"
    );
  });
});

describe("push credentials service: failures", () => {
  it("throws the nested backend error message and keeps the cause", async () => {
    const cause = Object.assign(new Error("Request failed"), {
      response: { status: 403, data: { error: { message: "Owners only" } } },
    });
    request.mockRejectedValue(cause);
    const error = await service.list("org_1").catch((e) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("Owners only");
    expect(error.cause).toBe(cause);
  });

  it("uses the top-level message, then a string body, then the transport message", async () => {
    const withResponse = (data: unknown) =>
      Object.assign(new Error("Transport"), {
        response: { status: 400, data },
      });
    request.mockRejectedValue(withResponse({ message: "Top level" }));
    await expect(service.list("org_1")).rejects.toThrow("Top level");
    request.mockRejectedValue(withResponse("plain text"));
    await expect(service.list("org_1")).rejects.toThrow("plain text");
    request.mockRejectedValue(withResponse(undefined));
    await expect(service.list("org_1")).rejects.toThrow("Transport");
  });

  it("propagates rejection from every method", async () => {
    request.mockRejectedValue(new Error("down"));
    await expect(service.list("o")).rejects.toThrow("down");
    await expect(service.updateApns(apnsInput, "o")).rejects.toThrow("down");
    await expect(service.updateFcm({}, "o")).rejects.toThrow("down");
    await expect(service.remove("apns", "o")).rejects.toThrow("down");
  });
});

describe("push credentials keys and queries", () => {
  it("builds the list key from the org id", () => {
    expect(pushCredentialsKeys.list("org_1")).toEqual([
      "organization",
      "push-credentials",
      "org_1",
    ]);
    expect(pushCredentialsKeys.list(null)).toEqual([
      "organization",
      "push-credentials",
      null,
    ]);
  });

  it("builds query options with the keyed org, no retry and a list fetcher", async () => {
    const options = pushCredentialsQueries.list("org_1");
    expect(options.queryKey).toEqual([
      "organization",
      "push-credentials",
      "org_1",
    ]);
    expect(options.retry).toBe(false);
    request.mockResolvedValue({ data: { data: [rawApns] } });
    const list = await (
      options.queryFn as unknown as () => Promise<unknown[]>
    )();
    expect(list).toHaveLength(1);
    expect(request.mock.calls[0][0].headers).toEqual(HEADERS);
  });

  it("resolves the org from the cookie when none is given", () => {
    document.cookie = "onchain.selectedOrgId=cookie_org; path=/";
    expect(pushCredentialsQueries.list().queryKey).toEqual([
      "organization",
      "push-credentials",
      "cookie_org",
    ]);
    expect(pushCredentialsQueries.list(null).queryKey[2]).toBe("cookie_org");
    clearCookie();
    expect(pushCredentialsQueries.list().queryKey[2]).toBeNull();
  });
});

describe("explainPushError", () => {
  it("returns null for no error", () => {
    expect(explainPushError(null)).toBeNull();
    expect(explainPushError("")).toBeNull();
  });

  it("explains known provider errors case-insensitively", () => {
    expect(explainPushError("InvalidProviderToken")).toBe(
      "Apple rejected this key. Check the Key ID, or generate a new key."
    );
    expect(explainPushError("topicdisallowed")).toBe(
      "This bundle ID doesn't belong to that team."
    );
    expect(explainPushError("Error: could not sign APNs token")).toBe(
      "That doesn't look like a valid .p8 file."
    );
    expect(explainPushError("PERMISSION_DENIED: nope")).toBe(
      "This service account can't reach that Firebase project."
    );
  });

  it("returns null for an unknown error", () => {
    expect(explainPushError("something else")).toBeNull();
  });
});
