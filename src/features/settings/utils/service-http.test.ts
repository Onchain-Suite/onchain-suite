import { describe, expect, it } from "vitest";

import {
  errorStatus,
  extractErrorMessage,
  toServiceError,
  unwrapEnvelope,
} from "./service-http";

const failure = (data: unknown, message = "Transport", status = 400) =>
  Object.assign(new Error(message), { response: { status, data } });

describe("unwrapEnvelope", () => {
  it("unwraps the data of an envelope", () => {
    expect(unwrapEnvelope({ success: true, data: [1] })).toEqual([1]);
    expect(unwrapEnvelope({ data: { a: 1 } })).toEqual({ a: 1 });
  });

  it("yields null for an explicit null, never the whole body", () => {
    expect(
      unwrapEnvelope({ success: true, data: null, name: "Raw" })
    ).toBeNull();
  });

  it("treats a body without a data key as the payload", () => {
    const bare = { success: true, removedEmail: "a@x.co" };
    expect(unwrapEnvelope(bare)).toBe(bare);
    expect(unwrapEnvelope([1, 2])).toEqual([1, 2]);
    expect(unwrapEnvelope(null)).toBeNull();
    expect(unwrapEnvelope(undefined)).toBeUndefined();
    expect(unwrapEnvelope("text")).toBe("text");
  });
});

describe("extractErrorMessage", () => {
  it("prefers the nested error, then the top level", () => {
    expect(
      extractErrorMessage(
        failure({ error: { message: "Nested" }, message: "Top" }),
        "fb"
      )
    ).toBe("Nested");
    expect(extractErrorMessage(failure({ message: "Top" }), "fb")).toBe("Top");
  });

  it("joins a message array and names unsupported chains", () => {
    expect(
      extractErrorMessage(failure({ message: ["a is bad", "b is bad"] }), "fb")
    ).toBe("a is bad; b is bad");
    expect(
      extractErrorMessage(
        failure({
          error: { code: "UNSUPPORTED_CHAINS", unsupportedChains: ["x", "y"] },
        }),
        "fb"
      )
    ).toBe("Unsupported chains: x, y");
  });

  it("falls back to the error string, a text body, the transport message, then the default", () => {
    expect(extractErrorMessage(failure({ error: "Bad Request" }), "fb")).toBe(
      "Bad Request"
    );
    expect(extractErrorMessage(failure("plain text"), "fb")).toBe("plain text");
    expect(extractErrorMessage(failure(undefined), "fb")).toBe("Transport");
    expect(extractErrorMessage(failure(undefined, " "), "fb")).toBe("fb");
    expect(extractErrorMessage("nope", "fb")).toBe("fb");
    expect(extractErrorMessage(null, "fb")).toBe("fb");
  });
});

describe("extractErrorMessage with a non-JSON body", () => {
  it("never shows an HTML error page, it falls to the transport message", () => {
    const html = "<html><body><h1>502 Bad Gateway</h1></body></html>";
    expect(extractErrorMessage(failure(html, "Bad gateway"), "fb")).toBe(
      "Bad gateway"
    );
    expect(extractErrorMessage(failure(`  \n${html}`, " "), "fb")).toBe("fb");
  });

  it("never shows a long text body", () => {
    const long = "x".repeat(201);
    expect(extractErrorMessage(failure(long, "Transport"), "fb")).toBe(
      "Transport"
    );
    expect(extractErrorMessage(failure(long, " "), "fb")).toBe("fb");
  });

  it("shows a short plain text body, up to 200 characters", () => {
    expect(extractErrorMessage(failure("Too many requests"), "fb")).toBe(
      "Too many requests"
    );
    const edge = "y".repeat(200);
    expect(extractErrorMessage(failure(edge), "fb")).toBe(edge);
  });
});

describe("toServiceError and errorStatus", () => {
  it("keeps the original as the cause", () => {
    const cause = failure({ message: "No" });
    const error = toServiceError(cause, "fb");
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("No");
    expect(error.cause).toBe(cause);
  });

  it("reads the status, or null without a response", () => {
    expect(errorStatus(failure({}, "x", 429))).toBe(429);
    expect(errorStatus(new Error("down"))).toBeNull();
    expect(errorStatus(null)).toBeNull();
  });
});
