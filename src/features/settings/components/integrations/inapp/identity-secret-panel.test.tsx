import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import IdentitySecretPanel from "./identity-secret-panel";
import { useInAppIdentitySecret } from "@/settings/hooks/use-inapp-identity-secret";
import {
  normalizeIdentitySecretStatus,
  normalizeRotatedSecret,
} from "@/settings/utils/inapp-identity";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const configured = {
  production: {
    configured: true,
    hint: "Ab3x",
    rotatedAt: "2026-12-10T09:00:00.000Z",
  },
  development: { configured: false, hint: null, rotatedAt: null },
};

const panel = (
  overrides: Partial<Parameters<typeof IdentitySecretPanel>[0]> = {}
) => {
  const props = {
    status: configured,
    isLoading: false,
    isError: false,
    rotatingEnvironment: null,
    revealed: null,
    copied: null,
    onRotate: vi.fn(),
    onDismissRevealed: vi.fn(),
    onCopy: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  render(<IdentitySecretPanel {...props} />);
  return props;
};

describe("IdentitySecretPanel", () => {
  it("shows only the last 4 characters of a configured secret", () => {
    panel();
    expect(screen.getByText("Ab3x")).toBeInTheDocument();
    expect(screen.getByText("Not created yet")).toBeInTheDocument();
  });

  it("creates a missing secret in one click", () => {
    const props = panel();
    fireEvent.click(screen.getByRole("button", { name: "Create secret" }));
    expect(props.onRotate).toHaveBeenCalledWith("development");
  });

  it("asks before rotating a live secret, then rotates", () => {
    const props = panel();
    fireEvent.click(screen.getByRole("button", { name: "Rotate" }));
    expect(props.onRotate).not.toHaveBeenCalled();
    expect(
      screen.getByText(/invalidates every user token/)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm rotate" }));
    expect(props.onRotate).toHaveBeenCalledWith("production");
  });

  it("shows a new secret once, with copy and dismiss", () => {
    const props = panel({
      revealed: { environment: "production", secret: "uis_live_SECRET" },
    });
    expect(screen.getByText("uis_live_SECRET")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Copy user signing secret" })
    );
    expect(props.onCopy).toHaveBeenCalledWith("secret", "uis_live_SECRET");
    fireEvent.click(screen.getByRole("button", { name: "I have stored it" }));
    expect(props.onDismissRevealed).toHaveBeenCalled();
  });
});

describe("identity secret normalizers", () => {
  it("reads both environments, enveloped or bare", () => {
    expect(normalizeIdentitySecretStatus({ data: configured })).toEqual(
      configured
    );
    expect(normalizeIdentitySecretStatus(null).production.configured).toBe(
      false
    );
  });

  it("returns null when no secret came back", () => {
    expect(normalizeRotatedSecret({}, "production")).toBeNull();
    expect(
      normalizeRotatedSecret({ secret: "uis_test_x" }, "development")
    ).toEqual({
      environment: "development",
      secret: "uis_test_x",
    });
  });
});

describe("useInAppIdentitySecret", () => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {children}
    </QueryClientProvider>
  );

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/secret/rotate") && init?.method === "POST") {
          expect(JSON.parse(String(init.body))).toEqual({
            environment: "production",
          });
          expect((init.headers as Record<string, string>)["x-org-id"]).toBe(
            "org_1"
          );
          return {
            ok: true,
            status: 201,
            json: async () => ({ secret: "uis_live_NEW", hint: "_NEW" }),
          } as Response;
        }
        return {
          ok: true,
          status: 200,
          json: async () => configured,
        } as Response;
      })
    );
  });

  it("loads the status and holds a rotated secret until dismissed", async () => {
    const { result } = renderHook(() => useInAppIdentitySecret("org_1"), {
      wrapper,
    });
    await waitFor(() =>
      expect(result.current.statusQuery.data).toEqual(configured)
    );

    act(() => result.current.rotate.mutate("production"));
    await waitFor(() =>
      expect(result.current.revealed).toEqual({
        environment: "production",
        secret: "uis_live_NEW",
      })
    );
    act(() => result.current.dismissRevealed());
    expect(result.current.revealed).toBeNull();
  });
});
