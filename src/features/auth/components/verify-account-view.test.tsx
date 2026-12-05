import { render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { VerifyAccountView } from "./verify-account-view";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams("token=abc"),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  vi.restoreAllMocks();
  push.mockReset();
});

describe("VerifyAccountView", () => {
  it("verifies a single-use token once, even under StrictMode", async () => {
    // A second call for the same token would be rejected as expired.
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json({ success: true }))
      .mockResolvedValue(
        Response.json({ message: "expired" }, { status: 410 })
      );

    render(
      <StrictMode>
        <VerifyAccountView />
      </StrictMode>
    );

    expect(await screen.findByText("Welcome aboard!")).toBeTruthy();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("Verification failed")).toBeNull();
  });
});
