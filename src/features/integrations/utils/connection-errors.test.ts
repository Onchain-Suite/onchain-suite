import { describe, expect, it } from "vitest";

import {
  ConnectionsError,
  isNotConnected,
  isReconnectRequired,
  needsConnect,
} from "./connection-errors";

const err = (code: string, message = "Connect it first.") =>
  new ConnectionsError(message, code, 400);

describe("connect states", () => {
  it("matches the not-connected codes exactly", () => {
    for (const app of ["SLACK", "CANVA", "FIGMA"]) {
      expect(isNotConnected(err(`${app}_NOT_CONNECTED`))).toBe(true);
      expect(isReconnectRequired(err(`${app}_RECONNECT_REQUIRED`))).toBe(true);
      expect(needsConnect(err(`${app}_RECONNECT_REQUIRED`))).toBe(true);
    }
  });

  it("ignores look-alike codes and message text", () => {
    expect(
      isNotConnected(err("REQUEST_FAILED", "Canva is not connected"))
    ).toBe(false);
    expect(isNotConnected(err("HUBSPOT_NOT_CONNECTED"))).toBe(false);
    expect(needsConnect(new Error("FIGMA_NOT_CONNECTED"))).toBe(false);
  });
});
