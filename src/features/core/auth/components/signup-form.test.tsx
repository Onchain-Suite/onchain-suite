import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authClient } from "@/lib/auth-client";

import { SignUpForm } from "./signup-form";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: { signUp: { email: vi.fn() } },
  signInWithGoogle: vi.fn(),
}));

vi.mock("@/features/core/auth/actions", () => ({
  syncUserDataWithGuard: vi.fn(async () => ({ success: true })),
}));

vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock("framer-motion", () => import("@/test/mocks/framer-motion"));

const mockedSignUp = vi.mocked(authClient.signUp.email);

const fillAndSubmit = (opts: { marketing: boolean }) => {
  fireEvent.change(screen.getByPlaceholderText("First name"), {
    target: { value: "Ada" },
  });
  fireEvent.change(screen.getByPlaceholderText("Last name"), {
    target: { value: "Lovelace" },
  });
  fireEvent.change(screen.getByPlaceholderText("Email"), {
    target: { value: "ada@example.com" },
  });
  fireEvent.change(screen.getByPlaceholderText("Create a password"), {
    target: { value: "Hunter2!Strong#Pass" },
  });
  fireEvent.change(screen.getByPlaceholderText("Confirm your password"), {
    target: { value: "Hunter2!Strong#Pass" },
  });
  const [terms, marketing] = screen.getAllByRole("checkbox");
  fireEvent.click(terms);
  if (opts.marketing) fireEvent.click(marketing);
  fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));
};

describe("SignUpForm consent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedSignUp.mockResolvedValue({ data: {}, error: null } as never);
  });

  it("sends acceptTerms and the marketing opt-in to the backend", async () => {
    render(<SignUpForm onSwitchToSignIn={vi.fn()} />);
    fillAndSubmit({ marketing: true });

    await waitFor(() => expect(mockedSignUp).toHaveBeenCalledTimes(1));
    expect(mockedSignUp.mock.calls[0][0]).toMatchObject({
      email: "ada@example.com",
      acceptTerms: true,
      marketingEmails: true,
    });
  });

  it("sends marketingEmails: false when the box is left unticked", async () => {
    render(<SignUpForm onSwitchToSignIn={vi.fn()} />);
    fillAndSubmit({ marketing: false });

    await waitFor(() => expect(mockedSignUp).toHaveBeenCalledTimes(1));
    expect(mockedSignUp.mock.calls[0][0]).toMatchObject({
      acceptTerms: true,
      marketingEmails: false,
    });
  });

  it("links the terms checkbox and the Google notice to the same legal pages", () => {
    render(<SignUpForm onSwitchToSignIn={vi.fn()} />);

    const terms = screen
      .getAllByRole("link", { name: "Terms of Service" })
      .map((a) => a.getAttribute("href"));
    const privacy = screen
      .getAllByRole("link", { name: "Privacy Policy" })
      .map((a) => a.getAttribute("href"));
    // One from the Google notice, one from the email sign-up checkbox.
    expect(terms).toEqual(["/terms", "/terms"]);
    expect(privacy).toEqual(["/privacy", "/privacy"]);
  });
});
