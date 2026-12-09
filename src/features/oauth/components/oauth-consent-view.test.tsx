import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { answerConsent, getClient } from "../oauth.service";
import { OAuthConsentView } from "./oauth-consent-view";

const REDIRECT = { value: "https://claude.ai/api/mcp/auth_callback" };
const query = () =>
  `client_id=claude&redirect_uri=${encodeURIComponent(REDIRECT.value)}&scope=openid+offline_access+campaigns%3Aread+campaigns%3Awrite+campaigns%3Asend&sig=s`;
let QUERY = query();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(QUERY),
}));

vi.mock("../oauth.service", () => ({
  getClient: vi.fn(),
  answerConsent: vi.fn(),
}));

const assign = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  REDIRECT.value = "https://claude.ai/api/mcp/auth_callback";
  QUERY = query();
  vi.mocked(getClient).mockResolvedValue({ name: "Claude" });
  vi.mocked(answerConsent).mockResolvedValue("https://claude.ai/cb?code=x");
  assign.mockReset();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { search: `?${QUERY}`, assign },
  });
});

describe("OAuthConsentView", () => {
  it("names the app and ticks only view access by default", async () => {
    render(<OAuthConsentView />);
    expect(
      await screen.findByText("Allow Claude to use OnchainSuite?")
    ).toBeTruthy();
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes.map((b) => b.getAttribute("aria-checked"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    expect(screen.getByText(/Reaches real people/)).toBeTruthy();
  });

  it("allows with identity scopes plus only what is ticked, and the signed query", async () => {
    render(<OAuthConsentView />);
    await screen.findByText("Allow Claude to use OnchainSuite?");
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    fireEvent.click(screen.getByRole("button", { name: "Allow" }));
    await waitFor(() => expect(assign).toHaveBeenCalled());
    expect(answerConsent).toHaveBeenCalledWith(
      true,
      ["openid", "offline_access", "campaigns:read", "campaigns:write"],
      QUERY
    );
    expect(assign).toHaveBeenCalledWith("https://claude.ai/cb?code=x");
  });

  it("deny sends the member's refusal back to the app", async () => {
    vi.mocked(answerConsent).mockResolvedValue(
      "https://claude.ai/cb?error=access_denied"
    );
    render(<OAuthConsentView />);
    await screen.findByText("Allow Claude to use OnchainSuite?");
    fireEvent.click(screen.getByRole("button", { name: "Deny" }));
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith(
        "https://claude.ai/cb?error=access_denied"
      )
    );
    expect(vi.mocked(answerConsent).mock.calls[0][0]).toBe(false);
  });

  it("says where access goes, and warns when that is not an app it knows", async () => {
    render(<OAuthConsentView />);
    await screen.findByText("Allow Claude to use OnchainSuite?");
    expect(screen.getByText("claude.ai")).toBeTruthy();
    expect(screen.queryByText(/has not verified this app/)).toBeNull();
  });

  it("warns that a self-registered app's name is unchecked", async () => {
    REDIRECT.value = "https://claude.ai.evil.example/cb";
    QUERY = query();
    render(<OAuthConsentView />);
    await screen.findByText("Allow Claude to use OnchainSuite?");
    expect(screen.getByText(/has not verified this app/)).toBeTruthy();
    expect(
      screen.getAllByText(/claude\.ai\.evil\.example/).length
    ).toBeGreaterThan(0);
  });
});
