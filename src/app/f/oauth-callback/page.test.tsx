import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import OAuthCallbackPage from "./page";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("channel=x&handle=me"),
}));

afterEach(() => vi.unstubAllGlobals());

describe("OAuthCallbackPage", () => {
  it("relays the linked channel to the opener once under StrictMode", () => {
    const postMessage = vi.fn();
    Object.defineProperty(window, "opener", {
      value: { postMessage },
      configurable: true,
    });
    render(
      <StrictMode>
        <OAuthCallbackPage />
      </StrictMode>
    );
    expect(postMessage).toHaveBeenCalledTimes(1);
  });
});
