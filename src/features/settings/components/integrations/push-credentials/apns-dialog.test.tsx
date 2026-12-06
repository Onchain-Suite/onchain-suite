import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApnsDialog } from "./apns-dialog";
import type { PushCredential } from "@/settings/push-credentials.service";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}));
vi.mock("@/settings/push-credentials.service", () => ({
  pushCredentialsService: { updateApns: vi.fn() },
}));

const cred = (teamId: string, keyId: string, bundleId: string) =>
  ({
    provider: "apns",
    config: { teamId, keyId, bundleId, sandbox: false },
  }) as unknown as PushCredential;

function ui(open: boolean, existing: PushCredential | null) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <ApnsDialog
        open={open}
        onOpenChange={vi.fn()}
        existing={existing}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>
  );
}

describe("ApnsDialog prefill", () => {
  it("reads the current credential each time it opens", () => {
    const { rerender } = render(ui(true, cred("TEAM1", "KEY1", "com.old")));
    expect(screen.getByLabelText("Team ID")).toHaveProperty("value", "TEAM1");
    rerender(ui(false, cred("TEAM1", "KEY1", "com.old")));
    rerender(ui(false, cred("TEAM2", "KEY2", "com.new")));
    rerender(ui(true, cred("TEAM2", "KEY2", "com.new")));
    expect(screen.getByLabelText("Team ID")).toHaveProperty("value", "TEAM2");
    expect(screen.getByLabelText("Key ID")).toHaveProperty("value", "KEY2");
    expect(screen.getByLabelText("Bundle ID")).toHaveProperty(
      "value",
      "com.new"
    );
  });

  it("never prefills the private key", () => {
    render(ui(true, cred("T", "K", "b")));
    expect(screen.getByPlaceholderText(/BEGIN PRIVATE KEY/)).toHaveProperty(
      "value",
      ""
    );
  });
});
