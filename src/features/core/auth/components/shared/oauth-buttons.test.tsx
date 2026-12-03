import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OAuthButtons } from "./oauth-buttons";

vi.mock("framer-motion", () => import("@/test/mocks/framer-motion"));

describe("OAuthButtons terms notice", () => {
  it("says continuing with Google accepts the terms, linking the legal pages", () => {
    render(<OAuthButtons onOAuthSignIn={vi.fn()} isLoading={false} />);

    const notice = screen.getByText(
      /By continuing with Google, you agree to our/
    );
    expect(notice.textContent).toBe(
      "By continuing with Google, you agree to our Terms of Service and Privacy Policy"
    );
    expect(
      screen
        .getByRole("link", { name: "Terms of Service" })
        .getAttribute("href")
    ).toBe("/terms");
    expect(
      screen.getByRole("link", { name: "Privacy Policy" }).getAttribute("href")
    ).toBe("/privacy");
  });
});
