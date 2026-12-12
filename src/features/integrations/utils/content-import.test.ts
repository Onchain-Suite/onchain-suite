import { describe, expect, it } from "vitest";

import type { FigmaFrame } from "../contracts";
import { ConnectionsError } from "./connection-errors";
import { importFailure, linkedFrame } from "./content-import";

const frame = (id: string): FigmaFrame => ({
  id,
  name: id,
  page: "Page 1",
  thumbnailUrl: null,
});

describe("importFailure", () => {
  it("offers a retry when Canva's export times out", () => {
    const byCode = importFailure(
      new ConnectionsError("Export timed out", "CANVA_EXPORT_TIMEOUT", 504)
    );
    expect(byCode.retryable).toBe(true);
    expect(byCode.message).toMatch(/took too long/);
  });

  it("offers a retry when the provider fails", () => {
    const f = importFailure(
      new ConnectionsError("Bad gateway", "REQUEST_FAILED", 502)
    );
    expect(f).toEqual({
      message: "The export failed on the provider's side. Try again.",
      retryable: true,
    });
  });

  it("keeps any other message as is, without a retry", () => {
    expect(
      importFailure(new ConnectionsError("Nope", "FORBIDDEN", 403))
    ).toEqual({
      message: "Nope",
      retryable: false,
    });
  });
});

describe("linkedFrame", () => {
  const frames = [frame("1:2"), frame("3:4")];

  it("picks the frame the link points at", () => {
    expect(linkedFrame(frames, "3:4")?.id).toBe("3:4");
  });

  it("falls back to the first frame, which the server lists first", () => {
    expect(linkedFrame(frames, "9:9")?.id).toBe("1:2");
  });

  it("picks nothing for a link without a frame", () => {
    expect(linkedFrame(frames, null)).toBeNull();
  });
});
