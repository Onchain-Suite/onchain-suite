import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  explainTelegramError,
  telegramService as service,
} from "./telegram.service";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: { request } }));

const HEADERS = { "x-org-id": "org_1", "x-onchain-silent-error": "1" };

const rawTelegram = {
  connector: "telegram",
  config: { username: "acme_bot", botId: 42 },
  fingerprint: "fp1",
  verified: true,
  verifiedAt: "2026-01-01T00:00:00Z",
  lastError: null,
  updatedAt: "2026-01-02T00:00:00Z",
};

const EMPTY_CONNECTION = {
  config: {},
  fingerprint: "",
  verified: false,
  verifiedAt: null,
  lastError: null,
  updatedAt: "",
};

const clearCookie = () => {
  document.cookie = "onchain.selectedOrgId=; max-age=0; path=/";
};

beforeEach(() => {
  request.mockReset();
  clearCookie();
});

describe("telegram service: getConnection", () => {
  it("lists channel connections and returns the telegram one", async () => {
    request.mockResolvedValue({
      data: {
        success: true,
        data: [{ connector: "discord" }, rawTelegram],
      },
    });
    const connection = await service.getConnection("org_1");
    expect(request).toHaveBeenCalledWith({
      method: "GET",
      url: "/organization/connections",
      params: { kind: "channel" },
      headers: HEADERS,
    });
    expect(connection).toEqual({
      config: { username: "acme_bot", botId: 42 },
      fingerprint: "fp1",
      verified: true,
      verifiedAt: "2026-01-01T00:00:00Z",
      lastError: null,
      updatedAt: "2026-01-02T00:00:00Z",
    });
  });

  it("reads a connections wrapper object", async () => {
    request.mockResolvedValue({
      data: { data: { connections: [rawTelegram] } },
    });
    expect((await service.getConnection("org_1"))?.fingerprint).toBe("fp1");
  });

  it("returns null when telegram is not connected or the body is empty", async () => {
    request.mockResolvedValue({ data: { data: [{ connector: "discord" }] } });
    expect(await service.getConnection("org_1")).toBeNull();
    request.mockResolvedValue({ data: { success: true, data: null } });
    expect(await service.getConnection("org_1")).toBeNull();
    request.mockResolvedValue({ data: {} });
    expect(await service.getConnection("org_1")).toBeNull();
    request.mockResolvedValue({ data: undefined });
    expect(await service.getConnection("org_1")).toBeNull();
    request.mockResolvedValue({ data: { data: { connections: "nope" } } });
    expect(await service.getConnection("org_1")).toBeNull();
  });

  it("coerces missing and mistyped fields to defaults", async () => {
    request.mockResolvedValue({
      data: {
        data: [
          {
            connector: "telegram",
            config: "bad",
            verified: "true",
            lastError: "",
            fingerprint: 5,
          },
        ],
      },
    });
    expect(await service.getConnection("org_1")).toEqual(EMPTY_CONNECTION);
  });

  it("uses the selected-org cookie when no org is passed", async () => {
    document.cookie = "onchain.selectedOrgId=cookie_org; path=/";
    request.mockResolvedValue({ data: { data: [] } });
    await service.getConnection();
    expect(request.mock.calls[0][0].headers).toEqual({
      "x-org-id": "cookie_org",
      "x-onchain-silent-error": "1",
    });
  });

  it("omits the org header when no org is known", async () => {
    request.mockResolvedValue({ data: { data: [] } });
    await service.getConnection();
    expect(request.mock.calls[0][0].headers).toEqual({
      "x-onchain-silent-error": "1",
    });
  });
});

describe("telegram service: connect", () => {
  it("puts the bot token and returns the verified connection", async () => {
    request.mockResolvedValue({ data: { success: true, data: rawTelegram } });
    const connection = await service.connect("123:abc", "org_1");
    expect(request).toHaveBeenCalledWith({
      method: "PUT",
      url: "/organization/connections/telegram",
      data: { botToken: "123:abc" },
      headers: HEADERS,
    });
    expect(connection.verified).toBe(true);
    expect(connection.config).toEqual({ username: "acme_bot", botId: 42 });
  });

  it("keeps a saved but unverified connection with its last error", async () => {
    request.mockResolvedValue({
      data: { data: { ...rawTelegram, verified: false, lastError: "401" } },
    });
    const connection = await service.connect("bad", "org_1");
    expect(connection.verified).toBe(false);
    expect(connection.lastError).toBe("401");
  });

  it("returns an empty unverified connection for a null or empty body", async () => {
    request.mockResolvedValue({ data: { success: true, data: null } });
    expect(await service.connect("t", "org_1")).toEqual(EMPTY_CONNECTION);
    request.mockResolvedValue({ data: undefined });
    expect(await service.connect("t", "org_1")).toEqual(EMPTY_CONNECTION);
  });
});

describe("telegram service: activate", () => {
  it("posts to the activate endpoint and returns the webhook url", async () => {
    request.mockResolvedValue({
      data: { success: true, data: { url: "https://hook/x" } },
    });
    expect(await service.activate("org_1")).toEqual({ url: "https://hook/x" });
    expect(request).toHaveBeenCalledWith({
      method: "POST",
      url: "/organization/connections/telegram/activate",
      headers: HEADERS,
    });
  });

  it("returns an empty url for a null, empty or url-less body", async () => {
    request.mockResolvedValue({ data: { data: null } });
    expect(await service.activate("org_1")).toEqual({ url: "" });
    request.mockResolvedValue({ data: undefined });
    expect(await service.activate("org_1")).toEqual({ url: "" });
    request.mockResolvedValue({ data: { data: { url: 5 } } });
    expect(await service.activate("org_1")).toEqual({ url: "" });
  });
});

describe("telegram service: createOptInLink", () => {
  it("posts the wallet address and returns the link", async () => {
    request.mockResolvedValue({
      data: {
        success: true,
        data: {
          url: "https://t.me/b?start=p",
          payload: "p",
          expiresInSeconds: 600,
        },
      },
    });
    expect(await service.createOptInLink("0xabc", "org_1")).toEqual({
      url: "https://t.me/b?start=p",
      payload: "p",
      expiresInSeconds: 600,
    });
    expect(request).toHaveBeenCalledWith({
      method: "POST",
      url: "/organization/connections/telegram/opt-in-link",
      data: { walletAddress: "0xabc" },
      headers: HEADERS,
    });
  });

  it("defaults a null or malformed body to empty strings and zero seconds", async () => {
    const empty = { url: "", payload: "", expiresInSeconds: 0 };
    request.mockResolvedValue({ data: { data: null } });
    expect(await service.createOptInLink("0xabc", "org_1")).toEqual(empty);
    request.mockResolvedValue({ data: undefined });
    expect(await service.createOptInLink("0xabc", "org_1")).toEqual(empty);
    request.mockResolvedValue({
      data: { data: { url: "u", payload: 3, expiresInSeconds: "60" } },
    });
    expect(await service.createOptInLink("0xabc", "org_1")).toEqual({
      url: "u",
      payload: "",
      expiresInSeconds: 0,
    });
  });
});

describe("telegram service: disconnect", () => {
  it("deletes the connection and resolves to undefined", async () => {
    request.mockResolvedValue({ data: { success: true, data: null } });
    await expect(service.disconnect("org_1")).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledWith({
      method: "DELETE",
      url: "/organization/connections/telegram",
      headers: HEADERS,
    });
  });
});

describe("telegram service: failures", () => {
  const withResponse = (data: unknown, message = "Transport") =>
    Object.assign(new Error(message), { response: { status: 400, data } });

  it("throws the nested backend message and keeps the cause", async () => {
    const cause = withResponse({ error: { message: "Bot gone" } });
    request.mockRejectedValue(cause);
    const error = await service.getConnection("org_1").catch((e) => e);
    expect(error.message).toBe("Bot gone");
    expect(error.cause).toBe(cause);
  });

  it("uses the top-level message, then a string body, then the transport message", async () => {
    request.mockRejectedValue(withResponse({ message: "Top level" }));
    await expect(service.connect("t", "org_1")).rejects.toThrow("Top level");
    request.mockRejectedValue(withResponse("plain text"));
    await expect(service.connect("t", "org_1")).rejects.toThrow("plain text");
    request.mockRejectedValue(withResponse(undefined));
    await expect(service.connect("t", "org_1")).rejects.toThrow("Transport");
  });

  it("propagates rejection from every method", async () => {
    request.mockRejectedValue(new Error("down"));
    await expect(service.getConnection("o")).rejects.toThrow("down");
    await expect(service.connect("t", "o")).rejects.toThrow("down");
    await expect(service.activate("o")).rejects.toThrow("down");
    await expect(service.createOptInLink("w", "o")).rejects.toThrow("down");
    await expect(service.disconnect("o")).rejects.toThrow("down");
  });
});

describe("explainTelegramError", () => {
  it("returns null for no error or an unknown one", () => {
    expect(explainTelegramError(null)).toBeNull();
    expect(explainTelegramError("")).toBeNull();
    expect(explainTelegramError("flood wait")).toBeNull();
  });

  it("matches 401 and 404 only as whole numbers", () => {
    expect(explainTelegramError("status 401.")).not.toBeNull();
    expect(explainTelegramError("(404)")).not.toBeNull();
    expect(explainTelegramError("retry after 14010s")).toBeNull();
    expect(explainTelegramError("chat 1404223")).toBeNull();
  });

  it("explains auth, not-found and not-connected errors", () => {
    const auth = "Telegram rejected this token. Copy it again from @BotFather.";
    expect(explainTelegramError("Unauthorized")).toBe(auth);
    expect(explainTelegramError("HTTP 401")).toBe(auth);
    expect(explainTelegramError("invalid token")).toBe(auth);
    expect(explainTelegramError("Not Found")).toBe(
      "That bot doesn't exist. Check the token from @BotFather."
    );
    expect(explainTelegramError("TELEGRAM_NOT_CONNECTED")).toBe(
      "Connect the bot token first, then activate."
    );
  });
});
