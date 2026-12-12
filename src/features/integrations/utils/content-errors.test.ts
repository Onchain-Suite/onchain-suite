import { describe, expect, it } from "vitest";

import { ConnectionsError } from "./connection-errors";
import { importFailure } from "./content-errors";

const err = (code: string, status: number | null = 400) =>
  new ConnectionsError("server says no", code, status);

describe("importFailure", () => {
  it("offers a retry when Canva's export times out", () => {
    const f = importFailure(err("CANVA_EXPORT_TIMEOUT", 504));
    expect(f.retryable).toBe(true);
    expect(f.message).toMatch(/took too long/);
  });

  it("offers a retry on a bare 502 or 504", () => {
    expect(importFailure(err("REQUEST_FAILED", 502))).toEqual({
      message: "The export failed on the provider's side. Try again.",
      retryable: true,
    });
    expect(importFailure(err("REQUEST_FAILED", 504)).retryable).toBe(true);
  });

  it("says every backend code in plain words", () => {
    const retryable = [
      "CANVA_RATE_LIMITED",
      "CANVA_UNAVAILABLE",
      "FIGMA_RENDER_FAILED",
    ];
    const final = [
      "CANVA_DESIGN_INVALID",
      "CANVA_DESIGN_UNAVAILABLE",
      "FIGMA_URL_INVALID",
      "FIGMA_FRAME_INVALID",
      "FIGMA_FRAME_NOT_FOUND",
      "FIGMA_FILE_UNAVAILABLE",
    ];
    for (const code of [...retryable, ...final]) {
      const f = importFailure(err(code));
      expect(f.message).not.toBe("server says no");
      expect(f.retryable).toBe(retryable.includes(code));
    }
  });

  it("keeps any other message as is, without a retry", () => {
    expect(importFailure(err("FORBIDDEN", 403))).toEqual({
      message: "server says no",
      retryable: false,
    });
    expect(importFailure("weird").message).toBe("The import failed.");
  });
});
