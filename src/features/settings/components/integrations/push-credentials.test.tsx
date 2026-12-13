import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PushCredentialsCard } from "./push-credentials";

const { request, toast, role } = vi.hoisted(() => ({
  request: vi.fn(),
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
  role: { current: "OWNER" as string | null },
}));

vi.mock("@/lib/api-client", () => ({ apiClient: { request } }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: role.current, loading: false }),
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));

const HEADERS = { "x-org-id": "org_1", "x-onchain-silent-error": "1" };

const apnsCred = {
  provider: "apns",
  config: {
    keyId: "KEY1234567",
    teamId: "TEAM123456",
    bundleId: "com.acme.app",
    sandbox: true,
  },
  fingerprint: "fp-apns",
  verified: true,
  verifiedAt: "2026-01-01T00:00:00Z",
  lastError: null,
  updatedAt: "2026-01-02T00:00:00Z",
};

const fcmCred = {
  provider: "fcm",
  config: { projectId: "proj-1", clientEmail: "svc@proj-1.iam" },
  fingerprint: "fp-fcm",
  verified: false,
  verifiedAt: null,
  lastError: "PERMISSION_DENIED: nope",
  updatedAt: "",
};

let listBody: unknown;
let listError: Error | null;

const calls = (method: string) =>
  request.mock.calls.map(([c]) => c).filter((c) => c.method === method);

function renderCard() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <PushCredentialsCard />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  request.mockReset();
  toast.success.mockReset();
  toast.warning.mockReset();
  toast.error.mockReset();
  role.current = "OWNER";
  listBody = { success: true, data: { credentials: [] } };
  listError = null;
  request.mockImplementation(async (config: { method: string }) => {
    if (config.method === "GET") {
      if (listError) throw listError;
      return { data: listBody };
    }
    return { data: { success: true, data: null } };
  });
});

describe("PushCredentialsCard: visibility", () => {
  it("renders nothing and fetches nothing for a member role", () => {
    for (const r of ["EDITOR", "VIEWER", null]) {
      role.current = r;
      const { container, unmount } = renderCard();
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
    expect(request).not.toHaveBeenCalled();
  });

  it("shows the card for an owner and for an admin", async () => {
    for (const r of ["OWNER", "ADMIN"]) {
      role.current = r;
      const { unmount } = renderCard();
      expect(
        await screen.findByRole("heading", { name: "Notifications" })
      ).toBeTruthy();
      unmount();
    }
  });
});

describe("PushCredentialsCard: states", () => {
  it("always shows the web push notice and the mobile section", async () => {
    renderCard();
    expect(screen.getByText("Web push")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("Mobile app push")).toBeTruthy();
    expect(screen.getByText("iOS · APNs")).toBeTruthy();
    expect(screen.getByText("Android · FCM")).toBeTruthy();
    await waitFor(() => expect(calls("GET")).toHaveLength(1));
  });

  it("fetches the credential list for the org with the silent header", async () => {
    renderCard();
    await waitFor(() => expect(calls("GET")).toHaveLength(1));
    expect(calls("GET")[0]).toEqual({
      method: "GET",
      url: "/organization/push-credentials",
      headers: HEADERS,
    });
  });

  it("hides the status pills while loading, then shows Not configured for both", async () => {
    renderCard();
    expect(screen.queryByText("Not configured")).toBeNull();
    expect(await screen.findAllByText("Not configured")).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Set up" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Replace" })).toBeNull();
  });

  it("shows a connected iOS credential with its summary, key and Replace", async () => {
    listBody = { success: true, data: { credentials: [apnsCred] } };
    renderCard();
    expect(await screen.findByText("Connected")).toBeTruthy();
    expect(screen.getByText("com.acme.app · Sandbox")).toBeTruthy();
    expect(screen.getByText("fp-apns")).toBeTruthy();
    expect(screen.getByText(/uploaded/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Replace" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
    // Android is still not set up.
    expect(screen.getAllByText("Not configured")).toHaveLength(1);
  });

  it("shows an unverified Android credential with a friendly and the raw error", async () => {
    listBody = { success: true, data: [fcmCred] };
    renderCard();
    expect(await screen.findByText("Saved, but not working")).toBeTruthy();
    expect(screen.getByText("proj-1")).toBeTruthy();
    expect(
      screen.getByText(
        "This service account can't reach that Firebase project."
      )
    ).toBeTruthy();
    expect(screen.getByText("PERMISSION_DENIED: nope")).toBeTruthy();
    expect(screen.queryByText(/uploaded/)).toBeNull();
  });

  it("treats a failed list as no credentials", async () => {
    listError = new Error("boom");
    renderCard();
    expect(await screen.findAllByText("Not configured")).toHaveLength(2);
  });

  it("treats a null list envelope as no credentials", async () => {
    listBody = { success: true, data: null };
    renderCard();
    expect(await screen.findAllByText("Not configured")).toHaveLength(2);
  });
});

describe("PushCredentialsCard: iOS setup", () => {
  const openApns = async () => {
    renderCard();
    await screen.findAllByText("Not configured");
    fireEvent.click(screen.getAllByRole("button", { name: "Set up" })[0]);
    return screen.findByRole("dialog");
  };

  const fill = () => {
    fireEvent.change(screen.getByPlaceholderText(/BEGIN PRIVATE KEY/), {
      target: { value: "  -----BEGIN PRIVATE KEY-----  " },
    });
    fireEvent.change(screen.getByLabelText("Key ID"), {
      target: { value: " ABC1234567 " },
    });
    fireEvent.change(screen.getByLabelText("Team ID"), {
      target: { value: "DEF8901234" },
    });
    fireEvent.change(screen.getByLabelText("Bundle ID"), {
      target: { value: " com.x.app " },
    });
  };

  it("opens the dialog with Save disabled until the form is valid", async () => {
    const dialog = await openApns();
    expect(within(dialog).getByText("iOS push (APNs)")).toBeTruthy();
    const save = within(dialog).getByRole("button", { name: "Save & verify" });
    expect(save).toHaveProperty("disabled", true);
    fill();
    expect(save).toHaveProperty("disabled", false);
    fireEvent.change(screen.getByLabelText("Key ID"), {
      target: { value: "short" },
    });
    expect(save).toHaveProperty("disabled", true);
  });

  it("sends the trimmed payload, and warns when the response carries no credential", async () => {
    await openApns();
    fill();
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(screen.getByRole("button", { name: "Save & verify" }));
    await waitFor(() => expect(calls("PUT")).toHaveLength(1));
    expect(calls("PUT")[0]).toEqual({
      method: "PUT",
      url: "/organization/push-credentials/apns",
      data: {
        privateKey: "-----BEGIN PRIVATE KEY-----",
        keyId: "ABC1234567",
        teamId: "DEF8901234",
        bundleId: "com.x.app",
        sandbox: true,
      },
      headers: HEADERS,
    });
    // The PUT response body is null, so the service falls back to an
    // unverified local credential.
    await waitFor(() => expect(toast.warning).toHaveBeenCalled());
  });

  it("closes with a success toast when the provider verifies the key", async () => {
    request.mockImplementation(async (config: { method: string }) => {
      if (config.method === "PUT") {
        return {
          data: { success: true, data: { ...apnsCred, verified: true } },
        };
      }
      return { data: listBody };
    });
    await openApns();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Save & verify" }));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("iOS push connected.")
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(calls("GET").length).toBeGreaterThan(1));
  });

  it("keeps the dialog open and warns when the key saved but did not verify", async () => {
    request.mockImplementation(async (config: { method: string }) => {
      if (config.method === "PUT") {
        return {
          data: {
            data: {
              ...apnsCred,
              verified: false,
              lastError: "InvalidProviderToken",
            },
          },
        };
      }
      return { data: listBody };
    });
    await openApns();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Save & verify" }));
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(
        "Saved, but Apple hasn't verified the key."
      )
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Saved, but not working yet.")).toBeTruthy();
    expect(
      screen.getByText(
        "Apple rejected this key. Check the Key ID, or generate a new key."
      )
    ).toBeTruthy();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("shows the server message in an error toast when the save is rejected", async () => {
    request.mockImplementation(async (config: { method: string }) => {
      if (config.method === "PUT") {
        throw Object.assign(new Error("Request failed"), {
          response: { status: 400, data: { error: { message: "Bad key" } } },
        });
      }
      return { data: listBody };
    });
    await openApns();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Save & verify" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Bad key"));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("closes without saving from the Close button", async () => {
    await openApns();
    // The dialog has a corner X and a footer Close; both just close it.
    fireEvent.click(
      screen.getAllByRole("button", { name: "Close" }).at(-1) as HTMLElement
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls("PUT")).toHaveLength(0);
  });

  it("prefills the ids from an existing credential when replacing", async () => {
    listBody = { success: true, data: { credentials: [apnsCred] } };
    renderCard();
    fireEvent.click(await screen.findByRole("button", { name: "Replace" }));
    expect(await screen.findByLabelText("Key ID")).toHaveProperty(
      "value",
      "KEY1234567"
    );
    expect(screen.getByLabelText("Team ID")).toHaveProperty(
      "value",
      "TEAM123456"
    );
    expect(screen.getByLabelText("Bundle ID")).toHaveProperty(
      "value",
      "com.acme.app"
    );
  });
});

describe("PushCredentialsCard: Android setup", () => {
  const account = {
    type: "service_account",
    project_id: "proj-1",
    client_email: "svc@proj-1.iam",
    private_key: "secret",
  };

  const openFcm = async () => {
    renderCard();
    await screen.findAllByText("Not configured");
    fireEvent.click(screen.getAllByRole("button", { name: "Set up" })[1]);
    await screen.findByRole("dialog");
  };

  const paste = (value: string) =>
    fireEvent.change(screen.getByPlaceholderText(/service_account/), {
      target: { value },
    });

  it("keeps Save disabled until JSON is pasted", async () => {
    await openFcm();
    expect(screen.getByText("Android push (FCM)")).toBeTruthy();
    const save = screen.getByRole("button", { name: "Save & verify" });
    expect(save).toHaveProperty("disabled", true);
    paste(JSON.stringify(account));
    expect(save).toHaveProperty("disabled", false);
  });

  it("saves the parsed service account and closes when verified", async () => {
    request.mockImplementation(async (config: { method: string }) => {
      if (config.method === "PUT") {
        return {
          data: { data: { ...fcmCred, verified: true, lastError: null } },
        };
      }
      return { data: listBody };
    });
    await openFcm();
    paste(JSON.stringify(account));
    fireEvent.click(screen.getByRole("button", { name: "Save & verify" }));
    await waitFor(() => expect(calls("PUT")).toHaveLength(1));
    expect(calls("PUT")[0]).toEqual({
      method: "PUT",
      url: "/organization/push-credentials/fcm",
      data: account,
      headers: HEADERS,
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Android push connected.")
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("rejects invalid JSON with a toast and no request", async () => {
    await openFcm();
    paste("{not json");
    fireEvent.click(screen.getByRole("button", { name: "Save & verify" }));
    expect(toast.error).toHaveBeenCalledWith(
      "That isn't valid JSON. Upload the service-account file."
    );
    expect(calls("PUT")).toHaveLength(0);
  });

  it("rejects JSON missing required fields with a toast and no request", async () => {
    await openFcm();
    paste(JSON.stringify({ project_id: "p" }));
    fireEvent.click(screen.getByRole("button", { name: "Save & verify" }));
    expect(toast.error).toHaveBeenCalledWith(
      "That JSON is missing project_id / client_email / private_key."
    );
    expect(calls("PUT")).toHaveLength(0);
  });

  it("shows the rejection message in an error toast", async () => {
    request.mockImplementation(async (config: { method: string }) => {
      if (config.method === "PUT") throw new Error("Network Error");
      return { data: listBody };
    });
    await openFcm();
    paste(JSON.stringify(account));
    fireEvent.click(screen.getByRole("button", { name: "Save & verify" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Network Error")
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("PushCredentialsCard: removal", () => {
  beforeEach(() => {
    listBody = {
      success: true,
      data: { credentials: [apnsCred, fcmCred] },
    };
  });

  it("asks for confirmation naming the platform, and Keep it cancels", async () => {
    renderCard();
    const removes = await screen.findAllByRole("button", { name: "Remove" });
    fireEvent.click(removes[0]);
    expect(await screen.findByText("Remove iOS push credential?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Keep it" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls("DELETE")).toHaveLength(0);
  });

  it("deletes the iOS credential, toasts, refetches and closes", async () => {
    renderCard();
    const removes = await screen.findAllByRole("button", { name: "Remove" });
    fireEvent.click(removes[0]);
    fireEvent.click(
      await screen.findByRole("button", { name: "Remove iOS credential" })
    );
    await waitFor(() => expect(calls("DELETE")).toHaveLength(1));
    expect(calls("DELETE")[0]).toEqual({
      method: "DELETE",
      url: "/organization/push-credentials/apns",
      headers: HEADERS,
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Credential removed.")
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(calls("GET").length).toBeGreaterThan(1));
  });

  it("deletes the Android credential", async () => {
    renderCard();
    const removes = await screen.findAllByRole("button", { name: "Remove" });
    fireEvent.click(removes[1]);
    fireEvent.click(
      await screen.findByRole("button", { name: "Remove Android credential" })
    );
    await waitFor(() => expect(calls("DELETE")).toHaveLength(1));
    expect(calls("DELETE")[0].url).toBe("/organization/push-credentials/fcm");
  });

  it("keeps the dialog open and toasts the message when the delete is rejected", async () => {
    request.mockImplementation(async (config: { method: string }) => {
      if (config.method === "DELETE") {
        throw Object.assign(new Error("Request failed"), {
          response: { status: 403, data: { message: "Owners only" } },
        });
      }
      return { data: listBody };
    });
    renderCard();
    const removes = await screen.findAllByRole("button", { name: "Remove" });
    fireEvent.click(removes[0]);
    fireEvent.click(
      await screen.findByRole("button", { name: "Remove iOS credential" })
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Owners only")
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(toast.success).not.toHaveBeenCalled();
  });
});
