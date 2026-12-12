import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { getSecurityStatus } from "@/lib/passkey";

import Security from "./security";

vi.mock("@/lib/api-client", () => ({
  apiClient: { get: vi.fn() },
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: vi.fn(),
    changePassword: vi.fn(),
    getSession: vi.fn(),
  },
}));

vi.mock("@/lib/passkey", () => ({
  getSecurityStatus: vi.fn(),
  listPasskeys: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("motion/react", () => import("@/test/mocks/motion"));

interface ModalStubProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange: () => Promise<void>;
}

vi.mock("@/settings/components/two-factor-auth-modal", () => ({
  default: ({ open, onOpenChange, onStatusChange }: ModalStubProps) =>
    open ? (
      <div role="dialog" aria-label="2FA modal stub">
        <button type="button" onClick={() => onOpenChange(false)}>
          close modal
        </button>
        <button
          type="button"
          onClick={() => {
            onStatusChange().catch(() => undefined);
          }}
        >
          report status change
        </button>
      </div>
    ) : null,
}));

vi.mock("@/settings/components/profile/passkeys-section", () => ({
  default: () => <div data-testid="passkeys-section" />,
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedUseSession = vi.mocked(authClient.useSession);
const mockedChangePassword = vi.mocked(authClient.changePassword);
const mockedGetSession = vi.mocked(authClient.getSession);
const mockedSecurityStatus = vi.mocked(getSecurityStatus);

const profile = (over: Record<string, unknown> = {}) =>
  ({
    data: {
      data: { name: "Ada", email: "ada@example.com", ...over },
    },
  }) as never;

const setTwoFactorAllowed = (allowed: boolean | undefined) => {
  mockedSecurityStatus.mockResolvedValue({
    passkeys: [],
    twoFactorEnabled: false,
    hasPassword: true,
    twoFactorAllowed: allowed,
  } as never);
};

const renderSecurity = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <Security />
    </QueryClientProvider>
  );
};

const loaded = async (over: Record<string, unknown> = {}) => {
  mockedGet.mockResolvedValue(profile(over));
  const utils = renderSecurity();
  await screen.findByText("Password");
  return utils;
};

const startEditing = async (over: Record<string, unknown> = {}) => {
  await loaded(over);
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  await screen.findByRole("button", { name: "Update password" });
};

const currentField = () => screen.getByLabelText("Current password");
const newField = () => screen.getByLabelText("New password");
const confirmField = () => screen.getByLabelText("Confirm new password");
const passwordInputs = () =>
  [currentField(), newField(), confirmField()] as HTMLInputElement[];
const fill = (current: string, next: string, confirm = next) => {
  fireEvent.change(currentField(), { target: { value: current } });
  fireEvent.change(newField(), { target: { value: next } });
  fireEvent.change(confirmField(), { target: { value: confirm } });
};
const update = () =>
  screen.getByRole("button", { name: /Update password|Updating/ });

// Lets already-resolved mocked requests land before asserting an absence.
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

const CURRENT = "test-current-pw";
const NEXT = "test-next-pw-1";

describe("Security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseSession.mockReturnValue({
      data: { user: { id: "u1" } },
      isPending: false,
    } as never);
    setTwoFactorAllowed(true);
    mockedChangePassword.mockResolvedValue({ data: {}, error: null } as never);
    mockedGetSession.mockResolvedValue({ data: {} } as never);
  });

  describe("loading and error states", () => {
    it("shows skeletons and no actions while the session is pending", () => {
      mockedUseSession.mockReturnValue({
        data: null,
        isPending: true,
      } as never);
      const { container } = renderSecurity();

      expect(screen.getByText("Security")).toBeInTheDocument();
      expect(container.querySelector(".animate-pulse")).not.toBeNull();
      expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
      expect(screen.queryByText("Password")).toBeNull();
      expect(screen.queryByTestId("passkeys-section")).toBeNull();
    });

    it("shows a retry message and hides every action when the profile fails", async () => {
      mockedGet.mockRejectedValue(new Error("boom"));
      renderSecurity();

      expect(
        await screen.findByText(/Live security details are temporarily/)
      ).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
      expect(screen.queryByRole("button", { name: /2FA/ })).toBeNull();
      expect(screen.queryByTestId("passkeys-section")).toBeNull();
    });

    it("refetches the profile on Retry and recovers", async () => {
      mockedGet.mockRejectedValueOnce(new Error("boom"));
      mockedGet.mockResolvedValue(profile());
      renderSecurity();

      fireEvent.click(await screen.findByRole("button", { name: "Retry" }));

      expect(await screen.findByText("Password")).toBeInTheDocument();
      expect(mockedGet).toHaveBeenCalledTimes(2);
    });
  });

  describe("read view", () => {
    it("shows the password row, the passkeys section and an Edit button", async () => {
      await loaded();

      expect(screen.getByText("Password managed securely")).toBeInTheDocument();
      expect(screen.getByTestId("passkeys-section")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
    });

    it("shows when the password was last changed", async () => {
      await loaded({ passwordChangedAt: "2026-03-15T12:00:00.000Z" });

      const expected = new Date("2026-03-15T12:00:00.000Z").toLocaleDateString(
        undefined,
        { month: "long", day: "numeric", year: "numeric" }
      );
      expect(screen.getByText(`Last changed ${expected}`)).toBeInTheDocument();
    });

    it("falls back to a neutral line for an unparseable date", async () => {
      await loaded({ passwordChangedAt: "not-a-date" });

      expect(screen.getByText("Password managed securely")).toBeInTheDocument();
      expect(screen.queryByText(/Last changed/)).toBeNull();
    });

    it("reads the alternative password-change field names", async () => {
      await loaded({ lastPasswordChangeAt: "2026-03-15T12:00:00.000Z" });

      expect(screen.getByText(/^Last changed /)).toBeInTheDocument();
    });
  });

  describe("two-factor visibility", () => {
    it("offers Set up 2FA and a Disabled row when it is allowed and off", async () => {
      await loaded();

      expect(
        await screen.findByRole("button", { name: "Set up 2FA" })
      ).toBeInTheDocument();
      expect(screen.getByText("Two-factor authentication")).toBeInTheDocument();
      expect(screen.getByText("Disabled")).toBeInTheDocument();
      expect(screen.getByText("Needs setup")).toBeInTheDocument();
    });

    it("offers Manage 2FA and a Protected row when it is on", async () => {
      await loaded({ twoFactorEnabled: true });

      expect(
        await screen.findByRole("button", { name: "Manage 2FA" })
      ).toBeInTheDocument();
      expect(screen.getByText("Enabled")).toBeInTheDocument();
      expect(screen.getByText("Protected")).toBeInTheDocument();
    });

    it("falls back to the session user for the 2FA state", async () => {
      mockedUseSession.mockReturnValue({
        data: { user: { id: "u1", twoFactorEnabled: true } },
        isPending: false,
      } as never);
      await loaded();

      expect(
        await screen.findByRole("button", { name: "Manage 2FA" })
      ).toBeInTheDocument();
    });

    it.each([
      ["not allowed for this member", false],
      ["not reported by the backend", undefined],
    ])("hides every 2FA control when it is %s", async (_name, allowed) => {
      setTwoFactorAllowed(allowed);
      await loaded();
      await waitFor(() => expect(mockedSecurityStatus).toHaveBeenCalled());
      await settle();

      expect(screen.queryByRole("button", { name: /2FA/ })).toBeNull();
      expect(screen.queryByText("Two-factor authentication")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Edit" }));
      expect(screen.queryByText("Two-factor authentication")).toBeNull();
      expect(screen.queryByRole("button", { name: /2FA/ })).toBeNull();
    });

    it("hides every 2FA control when the security status fails to load", async () => {
      mockedSecurityStatus.mockRejectedValue(new Error("boom"));
      await loaded();
      await waitFor(() => expect(mockedSecurityStatus).toHaveBeenCalled());
      await settle();

      expect(screen.queryByRole("button", { name: /2FA/ })).toBeNull();
      expect(screen.queryByText("Two-factor authentication")).toBeNull();
    });

    it("opens and closes the 2FA modal from the header action", async () => {
      await loaded();
      expect(screen.queryByRole("dialog")).toBeNull();

      fireEvent.click(
        await screen.findByRole("button", { name: "Set up 2FA" })
      );
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "close modal" }));
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("refreshes the session and the profile when the 2FA status changes", async () => {
      await loaded();
      fireEvent.click(
        await screen.findByRole("button", { name: "Set up 2FA" })
      );
      mockedGet.mockResolvedValue(profile({ twoFactorEnabled: true }));

      fireEvent.click(
        screen.getByRole("button", { name: "report status change" })
      );

      expect(
        await screen.findByRole("button", { name: "Manage 2FA" })
      ).toBeInTheDocument();
      expect(mockedGetSession).toHaveBeenCalledTimes(1);
      expect(mockedGet).toHaveBeenCalledTimes(2);
    });

    it("still refreshes the profile when the session refresh fails", async () => {
      mockedGetSession.mockRejectedValue(new Error("offline"));
      await loaded();
      fireEvent.click(
        await screen.findByRole("button", { name: "Set up 2FA" })
      );

      fireEvent.click(
        screen.getByRole("button", { name: "report status change" })
      );

      await waitFor(() => expect(mockedGet).toHaveBeenCalledTimes(2));
      expect(mockedGetSession).toHaveBeenCalledTimes(1);
    });
  });

  describe("editing the password", () => {
    it("opens two empty password fields and hides the passkeys section and header 2FA action", async () => {
      await startEditing();

      const inputs = passwordInputs();
      expect(inputs).toHaveLength(3);
      expect(inputs.map((input) => input.value)).toEqual(["", "", ""]);
      expect(screen.getByText("Current password")).toBeInTheDocument();
      expect(screen.getByText("New password")).toBeInTheDocument();
      expect(screen.queryByTestId("passkeys-section")).toBeNull();
      expect(screen.queryByRole("button", { name: "Set up 2FA" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    });

    it("opens the 2FA modal from the Enable 2FA row while editing", async () => {
      await startEditing();

      fireEvent.click(screen.getByRole("button", { name: "Enable 2FA" }));

      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("labels the editing 2FA row Manage 2FA when it is on", async () => {
      await startEditing({ twoFactorEnabled: true });

      expect(
        screen.getByRole("button", { name: "Manage 2FA" })
      ).toBeInTheDocument();
    });

    it("clears the typed passwords and closes the form on Cancel", async () => {
      await startEditing();
      fill(CURRENT, NEXT);

      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Edit" }));
      expect(passwordInputs().map((input) => input.value)).toEqual([
        "",
        "",
        "",
      ]);
      expect(mockedChangePassword).not.toHaveBeenCalled();
    });
  });

  describe("changing the password", () => {
    it.each([
      ["both fields are blank", "", ""],
      ["the current password is blank", "", NEXT],
      ["the new password is blank", CURRENT, ""],
    ])("refuses to submit when %s", async (_name, current, next) => {
      await startEditing();
      fill(current, next);

      fireEvent.click(update());

      expect(toast.error).toHaveBeenCalledWith(
        "Please fill in both password fields"
      );
      expect(mockedChangePassword).not.toHaveBeenCalled();
      expect(toast.success).not.toHaveBeenCalled();
      expect(update()).toBeEnabled();
    });

    it("changes the password, revokes other sessions and closes the form", async () => {
      await startEditing();
      fill(CURRENT, NEXT);

      fireEvent.click(update());

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          "Password changed successfully"
        )
      );
      expect(mockedChangePassword).toHaveBeenCalledTimes(1);
      expect(mockedChangePassword).toHaveBeenCalledWith({
        currentPassword: CURRENT,
        newPassword: NEXT,
        revokeOtherSessions: true,
      });
      expect(toast.error).not.toHaveBeenCalled();
      expect(await screen.findByText("Password")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Update password" })
      ).toBeNull();
    });

    it("clears the typed passwords after a successful change", async () => {
      await startEditing();
      fill(CURRENT, NEXT);
      fireEvent.click(update());
      await screen.findByRole("button", { name: "Edit" });

      fireEvent.click(screen.getByRole("button", { name: "Edit" }));

      expect(passwordInputs().map((input) => input.value)).toEqual([
        "",
        "",
        "",
      ]);
    });

    it.each([
      [
        "is shorter than 8 characters",
        CURRENT,
        "abcdefg",
        "abcdefg",
        "newPassword",
        "Use at least 8 characters",
      ],
      [
        "does not match the confirmation",
        CURRENT,
        NEXT,
        `${NEXT}x`,
        "confirmPassword",
        "Passwords do not match",
      ],
      [
        "equals the current password",
        CURRENT,
        CURRENT,
        CURRENT,
        "newPassword",
        "Use a different password from your current one",
      ],
    ])(
      "blocks the request and shows an inline error when the new password %s",
      async (_name, current, next, confirm, field, message) => {
        await startEditing();
        fill(current, next, confirm);

        fireEvent.click(update());

        expect(await screen.findByText(message)).toBeInTheDocument();
        const input = field === "newPassword" ? newField() : confirmField();
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription(message);
        expect(mockedChangePassword).not.toHaveBeenCalled();
        expect(toast.success).not.toHaveBeenCalled();
        expect(update()).toBeEnabled();
      }
    );

    it("accepts a password of exactly 8 characters", async () => {
      await startEditing();
      fill(CURRENT, "abcdefgh");

      fireEvent.click(update());

      await waitFor(() =>
        expect(mockedChangePassword).toHaveBeenCalledWith({
          currentPassword: CURRENT,
          newPassword: "abcdefgh",
          revokeOtherSessions: true,
        })
      );
    });

    it("disables the button and shows progress while the change is pending", async () => {
      await startEditing();
      let resolveChange: (value: unknown) => void = () => undefined;
      mockedChangePassword.mockReturnValue(
        new Promise((resolve) => {
          resolveChange = resolve;
        }) as never
      );
      fill(CURRENT, NEXT);

      fireEvent.click(update());

      const pending = await screen.findByRole("button", {
        name: "Updating...",
      });
      expect(pending).toBeDisabled();
      fireEvent.click(pending);
      expect(mockedChangePassword).toHaveBeenCalledTimes(1);
      expect(toast.success).not.toHaveBeenCalled();

      resolveChange({ data: {}, error: null });
      await waitFor(() => expect(toast.success).toHaveBeenCalled());
    });

    it.each([
      ["a wrong current password", new Error("Invalid password")],
      [
        "a rate limit",
        Object.assign(new Error("Too many requests"), { status: 429 }),
      ],
      ["a network failure", new TypeError("Failed to fetch")],
    ])(
      "shows an error, keeps the form and the typed values on %s",
      async (_name, failure) => {
        await startEditing();
        mockedChangePassword.mockRejectedValue(failure);
        fill(CURRENT, NEXT);

        fireEvent.click(update());

        await waitFor(() =>
          expect(toast.error).toHaveBeenCalledWith("Failed to change password")
        );
        expect(toast.success).not.toHaveBeenCalled();
        expect(passwordInputs().map((input) => input.value)).toEqual([
          CURRENT,
          NEXT,
          NEXT,
        ]);
        expect(update()).toHaveTextContent("Update password");
        expect(update()).toBeEnabled();
      }
    );

    it.each([
      [
        "a wrong current password",
        { status: 400, message: "Invalid password" },
        "Invalid password",
      ],
      [
        "a rate limit",
        { status: 429, message: "Too many requests" },
        "Too many requests",
      ],
      [
        "an error with no message",
        { status: 500 },
        "Couldn't change your password",
      ],
    ])(
      "treats a resolved { error } (%s) as a failure: error toast, form and values kept",
      async (_name, error, message) => {
        // better-auth resolves `{ data: null, error }` instead of throwing.
        mockedChangePassword.mockResolvedValue({ data: null, error } as never);
        await startEditing();
        fill(CURRENT, NEXT);

        fireEvent.click(update());

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
        expect(toast.success).not.toHaveBeenCalled();
        expect(passwordInputs().map((input) => input.value)).toEqual([
          CURRENT,
          NEXT,
          NEXT,
        ]);
        expect(update()).toBeEnabled();
      }
    );

    it("allows a retry after a failure", async () => {
      await startEditing();
      mockedChangePassword.mockRejectedValueOnce(new Error("Invalid password"));
      fill(CURRENT, NEXT);
      fireEvent.click(update());
      await waitFor(() => expect(toast.error).toHaveBeenCalled());

      fireEvent.click(update());

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          "Password changed successfully"
        )
      );
      expect(mockedChangePassword).toHaveBeenCalledTimes(2);
    });
  });
});
