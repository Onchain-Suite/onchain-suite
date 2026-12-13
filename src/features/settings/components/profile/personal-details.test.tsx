import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useTimezones } from "@/hooks/client/use-timezones";
import { apiClient } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";

import PersonalDetails from "./personal-details";

vi.mock("@/lib/api-client", () => ({
  apiClient: { get: vi.fn(), put: vi.fn() },
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: { useSession: vi.fn() },
}));

vi.mock("@/hooks/client/use-timezones", () => ({
  useTimezones: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("motion/react", () => import("@/test/mocks/motion"));

const mockedGet = vi.mocked(apiClient.get);
const mockedPut = vi.mocked(apiClient.put);
const mockedUseSession = vi.mocked(authClient.useSession);
const mockedUseTimezones = vi.mocked(useTimezones);

const TIMEZONES = [
  { id: "UTC", short: "UTC", offset: "+00:00", label: "UTC (UTC, +00:00)" },
  {
    id: "Europe/Paris",
    short: "CET",
    offset: "+01:00",
    label: "Europe/Paris (CET, +01:00)",
  },
  {
    id: "America/New_York",
    short: "EST",
    offset: "-05:00",
    label: "America/New_York (EST, -05:00)",
  },
];

const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

const baseProfile = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  timezone: "Europe/Paris",
};

const respond = (profile: unknown) => ({ data: { data: profile } }) as never;

const setSession = (
  user: Record<string, unknown> | null,
  isPending = false
) => {
  mockedUseSession.mockReturnValue({
    data: user ? { user } : null,
    isPending,
  } as never);
};

const renderDetails = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <PersonalDetails />
    </QueryClientProvider>
  );
};

const loaded = async (profile: unknown = baseProfile) => {
  mockedGet.mockResolvedValue(respond(profile));
  const utils = renderDetails();
  await screen.findByRole("button", { name: "Edit" });
  return utils;
};

const startEditing = async (profile: unknown = baseProfile) => {
  await loaded(profile);
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  await screen.findByRole("button", { name: "Save changes" });
};

const save = () => screen.getByRole("button", { name: /Save changes|Saving/ });

const PREFERENCE_PROFILE = {
  ...baseProfile,
  productUpdatesAndAnnouncements: true,
  tipsEmails: false,
  marketingEmails: "yes",
  zkIntegration: false,
};

describe("PersonalDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setSession({ id: "u1" });
    mockedUseTimezones.mockReturnValue({
      items: TIMEZONES,
      loading: false,
    });
    mockedPut.mockResolvedValue({ data: {} } as never);
  });

  describe("loading, error and empty states", () => {
    it("shows skeletons and no Edit button while the session is pending", () => {
      setSession(null, true);
      const { container } = renderDetails();

      expect(screen.getByText("Profile details")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
      expect(screen.queryByText("Full name")).toBeNull();
      expect(container.querySelector(".animate-pulse")).not.toBeNull();
      expect(mockedGet).not.toHaveBeenCalled();
    });

    it("requests the profile silently once the session resolves", async () => {
      await loaded();

      expect(mockedGet).toHaveBeenCalledTimes(1);
      expect(mockedGet).toHaveBeenCalledWith("/user/profile", {
        headers: { "x-onchain-silent-error": "1" },
      });
    });

    it("shows a retry message and no Edit button when the profile fails to load", async () => {
      mockedGet.mockRejectedValue(new Error("boom"));
      renderDetails();

      expect(
        await screen.findByText(/couldn't load your live profile data/)
      ).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
      expect(screen.queryByText("Full name")).toBeNull();
    });

    it("refetches when Retry is pressed and renders the recovered profile", async () => {
      mockedGet.mockRejectedValueOnce(new Error("boom"));
      mockedGet.mockResolvedValue(respond(baseProfile));
      renderDetails();

      fireEvent.click(await screen.findByRole("button", { name: "Retry" }));

      expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
      expect(mockedGet).toHaveBeenCalledTimes(2);
      expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    });

    it("renders dashes for an empty profile, never made-up values", async () => {
      await loaded({});

      const dl = screen.getByText("Full name").closest("dl") as HTMLElement;
      expect(within(dl).getAllByText("-")).toHaveLength(2);
      expect(screen.queryByText("Email preferences")).toBeNull();
    });

    it("treats a non-object payload as an empty profile", async () => {
      mockedGet.mockResolvedValue({ data: "oops" } as never);
      renderDetails();
      await screen.findByRole("button", { name: "Edit" });

      const dl = screen.getByText("Full name").closest("dl") as HTMLElement;
      expect(within(dl).getAllByText("-")).toHaveLength(2);
    });
  });

  describe("read view", () => {
    it("shows name, email and timezone from the profile", async () => {
      await loaded();

      expect(screen.getByText("Full name")).toBeInTheDocument();
      expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
      expect(screen.getByText("ada@example.com")).toBeInTheDocument();
      expect(screen.getByText("Europe/Paris")).toBeInTheDocument();
    });

    it("unwraps a user nested inside the data envelope", async () => {
      await loaded({ user: baseProfile });
      expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    });

    it("accepts a bare body without the data envelope", async () => {
      mockedGet.mockResolvedValue({ data: baseProfile } as never);
      renderDetails();

      expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
      expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    });

    it("builds the name from first and last name when there is no full name", async () => {
      await loaded({ firstName: "Grace", lastName: "Hopper", email: "g@x.io" });

      expect(screen.getByText("Grace Hopper")).toBeInTheDocument();
    });

    it("falls back to the session user for missing fields", async () => {
      setSession({
        name: "Session Person",
        email: "session@example.com",
        timezone: "America/New_York",
      });
      await loaded({});

      expect(screen.getByText("Session Person")).toBeInTheDocument();
      expect(screen.getByText("session@example.com")).toBeInTheDocument();
      expect(screen.getByText("America/New_York")).toBeInTheDocument();
    });

    it("prefers profile values over the session user", async () => {
      setSession({ name: "Session Person", email: "session@example.com" });
      await loaded(baseProfile);

      expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
      expect(screen.queryByText("Session Person")).toBeNull();
      expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    });

    it("falls back to the browser timezone when none is known", async () => {
      await loaded({ name: "Ada", email: "a@x.io" });

      expect(screen.getByText(browserZone)).toBeInTheDocument();
    });

    it("lists email preferences with enabled or disabled badges, hiding ZK integration", async () => {
      await loaded(PREFERENCE_PROFILE);

      expect(screen.getByText("Email preferences")).toBeInTheDocument();
      const rows = [
        ["Product updates and announcements", "Enabled"],
        ["Tips and best practices", "Disabled"],
        ["Marketing and promotional emails", "Enabled"],
      ];
      for (const [label, state] of rows) {
        const row = screen.getByText(label).parentElement as HTMLElement;
        expect(within(row).getByText(state)).toBeInTheDocument();
      }
      expect(screen.queryByText("ZK integration")).toBeNull();
    });

    it("reads preferences from nested settings objects", async () => {
      await loaded({
        ...baseProfile,
        notificationPreferences: { tipsEmails: "off", marketingEmails: 1 },
      });

      const tips = screen.getByText("Tips and best practices")
        .parentElement as HTMLElement;
      const marketing = screen.getByText("Marketing and promotional emails")
        .parentElement as HTMLElement;
      expect(within(tips).getByText("Disabled")).toBeInTheDocument();
      expect(within(marketing).getByText("Enabled")).toBeInTheDocument();
    });

    it("omits the preferences panel when the profile has none", async () => {
      await loaded(baseProfile);

      expect(screen.queryByText("Email preferences")).toBeNull();
    });
  });

  describe("editing", () => {
    it("opens a form with the current values and a disabled email field", async () => {
      await startEditing();

      expect(screen.getByDisplayValue("Ada")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Lovelace")).toBeInTheDocument();
      expect(screen.getByDisplayValue("ada@example.com")).toBeDisabled();
      expect(screen.getByRole("combobox")).toHaveTextContent(
        "Europe/Paris (CET, +01:00)"
      );
      expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
      expect(save()).toBeEnabled();
    });

    it("splits a multi-word surname into the last name", async () => {
      await startEditing({ ...baseProfile, name: "Ada King Lovelace" });

      expect(screen.getByDisplayValue("Ada")).toBeInTheDocument();
      expect(screen.getByDisplayValue("King Lovelace")).toBeInTheDocument();
    });

    it("disables the timezone picker while timezones load", async () => {
      mockedUseTimezones.mockReturnValue({ items: [], loading: true });
      await startEditing();

      expect(screen.getByRole("combobox")).toBeDisabled();
    });

    it("lists every timezone option", async () => {
      await startEditing();

      fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });

      const options = await screen.findAllByRole("option");
      expect(options.map((o) => o.textContent)).toEqual(
        TIMEZONES.map((tz) => tz.label)
      );
    });

    it("discards edits and closes the form on Cancel", async () => {
      await startEditing();
      fireEvent.change(screen.getByDisplayValue("Ada"), {
        target: { value: "Changed" },
      });

      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
      expect(mockedPut).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("button", { name: "Edit" }));
      expect(screen.getByDisplayValue("Ada")).toBeInTheDocument();
      expect(screen.queryByDisplayValue("Changed")).toBeNull();
    });
  });

  describe("saving", () => {
    it("sends the joined name, timezone and zk flag in both spellings", async () => {
      await startEditing();
      fireEvent.change(screen.getByDisplayValue("Ada"), {
        target: { value: "Augusta" },
      });
      fireEvent.change(screen.getByDisplayValue("Lovelace"), {
        target: { value: "King" },
      });

      fireEvent.click(save());

      await waitFor(() => expect(mockedPut).toHaveBeenCalledTimes(1));
      expect(mockedPut).toHaveBeenCalledWith("/user/profile", {
        name: "Augusta King",
        timezone: "Europe/Paris",
        zkIntegration: false,
        zk_integration: false,
      });
    });

    it("sends the chosen timezone", async () => {
      await startEditing();
      fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
      fireEvent.click(
        await screen.findByRole("option", {
          name: "America/New_York (EST, -05:00)",
        })
      );

      fireEvent.click(save());

      await waitFor(() => expect(mockedPut).toHaveBeenCalledTimes(1));
      expect(mockedPut).toHaveBeenCalledWith(
        "/user/profile",
        expect.objectContaining({ timezone: "America/New_York" })
      );
    });

    it("trims the joined name when a part is blank", async () => {
      await startEditing();
      fireEvent.change(screen.getByDisplayValue("Lovelace"), {
        target: { value: "" },
      });

      fireEvent.click(save());

      await waitFor(() => expect(mockedPut).toHaveBeenCalledTimes(1));
      expect(mockedPut).toHaveBeenCalledWith(
        "/user/profile",
        expect.objectContaining({ name: "Ada" })
      );
    });

    it.each([
      ["both cleared", "", ""],
      ["both blank after trimming", "  ", "\t"],
      ["the first emptied and the last blank", "", "  "],
    ])(
      "blocks saving, with an inline error, when the name is %s",
      async (_name, first, last) => {
        await startEditing();
        fireEvent.change(screen.getByDisplayValue("Ada"), {
          target: { value: first },
        });
        fireEvent.change(screen.getByDisplayValue("Lovelace"), {
          target: { value: last },
        });
        expect(
          screen.queryByText("Enter a first name or a last name")
        ).toBeNull();

        fireEvent.click(save());

        expect(
          await screen.findByText("Enter a first name or a last name")
        ).toBeInTheDocument();
        expect(screen.getByLabelText("First name")).toHaveAttribute(
          "aria-invalid",
          "true"
        );
        expect(screen.getByLabelText("Last name")).toHaveAccessibleDescription(
          "Enter a first name or a last name"
        );
        expect(mockedPut).not.toHaveBeenCalled();
        expect(save()).toBeEnabled();
      }
    );

    it("clears the name error once a name part is typed, then saves", async () => {
      await startEditing();
      fireEvent.change(screen.getByLabelText("First name"), {
        target: { value: "" },
      });
      fireEvent.change(screen.getByLabelText("Last name"), {
        target: { value: "" },
      });
      fireEvent.click(save());
      await screen.findByText("Enter a first name or a last name");

      fireEvent.change(screen.getByLabelText("Last name"), {
        target: { value: "Hopper" },
      });
      expect(
        screen.queryByText("Enter a first name or a last name")
      ).toBeNull();
      fireEvent.click(save());

      await waitFor(() => expect(mockedPut).toHaveBeenCalledTimes(1));
      expect(mockedPut).toHaveBeenCalledWith(
        "/user/profile",
        expect.objectContaining({ name: "Hopper" })
      );
    });

    it("labels every editable field so each has an accessible name", async () => {
      await startEditing();

      expect(screen.getByLabelText("First name")).toHaveValue("Ada");
      expect(screen.getByLabelText("Last name")).toHaveValue("Lovelace");
      expect(screen.getByLabelText("Email address")).toBeDisabled();
      expect(screen.getByLabelText("Timezone")).toBe(
        screen.getByRole("combobox")
      );
    });

    it("includes only top-level preference keys and the toggled zk flag", async () => {
      await startEditing({
        ...PREFERENCE_PROFILE,
        notifications: { tipsEmails: true },
      });
      const switches = screen.getAllByRole("switch");
      // product updates, tips, marketing, then ZK integration last
      expect(switches).toHaveLength(4);
      expect(switches.map((s) => s.getAttribute("aria-checked"))).toEqual([
        "true",
        "false",
        "true",
        "false",
      ]);
      fireEvent.click(switches[1]);
      fireEvent.click(switches[3]);
      expect(screen.getByText("Enabled", { selector: "span" })).toBeTruthy();

      fireEvent.click(save());

      await waitFor(() => expect(mockedPut).toHaveBeenCalledTimes(1));
      expect(mockedPut).toHaveBeenCalledWith("/user/profile", {
        name: "Ada Lovelace",
        timezone: "Europe/Paris",
        zkIntegration: true,
        zk_integration: true,
        productUpdatesAndAnnouncements: true,
        tipsEmails: true,
        marketingEmails: true,
      });
    });

    it("never writes a preference that only exists in a nested object", async () => {
      await startEditing({
        ...baseProfile,
        notificationPreferences: { tipsEmails: true },
      });
      fireEvent.click(screen.getAllByRole("switch")[0]);

      fireEvent.click(save());

      await waitFor(() => expect(mockedPut).toHaveBeenCalledTimes(1));
      expect(mockedPut).toHaveBeenCalledWith("/user/profile", {
        name: "Ada Lovelace",
        timezone: "Europe/Paris",
        zkIntegration: false,
        zk_integration: false,
      });
    });

    it("shows the ZK integration state next to its switch", async () => {
      await startEditing({ ...baseProfile, zk_integration: true });

      expect(screen.getByText("ZK integration")).toBeInTheDocument();
      expect(screen.getByText("Enabled")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("switch"));
      expect(screen.getByText("Disabled")).toBeInTheDocument();
    });

    it("confirms, refetches the profile and leaves edit mode on success", async () => {
      await startEditing();
      mockedGet.mockResolvedValue(
        respond({ ...baseProfile, name: "Augusta Lovelace" })
      );
      fireEvent.change(screen.getByDisplayValue("Ada"), {
        target: { value: "Augusta" },
      });

      fireEvent.click(save());

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          "Profile updated successfully"
        )
      );
      expect(await screen.findByText("Augusta Lovelace")).toBeInTheDocument();
      expect(mockedGet).toHaveBeenCalledTimes(2);
      expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("disables saving and shows progress while the request is pending", async () => {
      await startEditing();
      let resolvePut: (value: unknown) => void = () => undefined;
      mockedPut.mockReturnValue(
        new Promise((resolve) => {
          resolvePut = resolve;
        }) as never
      );

      fireEvent.click(save());

      const pending = await screen.findByRole("button", { name: "Saving..." });
      expect(pending).toBeDisabled();
      expect(toast.success).not.toHaveBeenCalled();

      resolvePut({ data: {} });
      await waitFor(() => expect(toast.success).toHaveBeenCalled());
    });

    it("stays in edit mode with typed values and no success toast when saving fails", async () => {
      await startEditing();
      mockedPut.mockRejectedValue(new Error("Network Error"));
      fireEvent.change(screen.getByDisplayValue("Ada"), {
        target: { value: "Augusta" },
      });

      fireEvent.click(save());

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Failed to update profile")
      );
      expect(toast.success).not.toHaveBeenCalled();
      expect(screen.getByDisplayValue("Augusta")).toBeInTheDocument();
      expect(save()).toHaveTextContent("Save changes");
      expect(save()).toBeEnabled();
      expect(mockedGet).toHaveBeenCalledTimes(1);
    });
  });
});
