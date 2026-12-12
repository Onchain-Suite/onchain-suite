import {
  fireEvent,
  render as rtlRender,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SettingsPage from "./page";

const { replace, nav, state } = vi.hoisted(() => {
  const replace = vi.fn();
  return {
    replace,
    nav: { params: new URLSearchParams() as URLSearchParams | null },
    state: {
      role: null as string | null,
      approval: undefined as unknown,
      fieldsSupported: false,
      fieldsError: false,
    },
  };
});

interface MotionDivStubProps {
  children: ReactNode;
  className?: string;
}

vi.mock("motion/react", () => ({
  AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, className }: MotionDivStubProps) => (
      <div className={className}>{children}</div>
    ),
  },
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: state.role, loading: false }),
}));
vi.mock("@/settings/hooks/use-sending-approval", () => ({
  useSendingApproval: () => ({ data: state.approval }),
}));
vi.mock("@/audience", () => ({
  useContactFields: () => ({
    supported: state.fieldsSupported,
    query: { isError: state.fieldsError },
  }),
}));
vi.mock("@/audience/client", () => ({
  ContactFieldsManager: () => <div>Contact fields panel</div>,
  ExportRequestsPanel: () => <div>Export requests panel</div>,
}));
vi.mock("@/settings/components/audit/audit-log", () => ({
  default: () => <div>Audit log panel</div>,
}));
vi.mock("@/settings/components/billing/billing", () => ({
  default: () => <div>Billing panel</div>,
}));
vi.mock("@/settings/components/privacy/privacy", () => ({
  default: () => <div>Privacy panel</div>,
}));
vi.mock("@/settings/components/profile/profile", () => ({
  default: () => <div>Profile panel</div>,
}));
vi.mock("@/settings/components/rewards/rewards", () => ({
  default: () => <div>Rewards panel</div>,
}));
vi.mock(
  "@/settings/components/sending-approval/sending-approval-section",
  () => ({
    SendingApprovalSection: () => <div>Sending approval panel</div>,
  })
);
vi.mock("@/settings/components/team/team", () => ({
  default: () => <div>Team panel</div>,
}));
vi.mock("@/settings/pages/company-settings-view", () => ({
  default: () => <div>Account panel</div>,
}));

// The tab lives in the URL through nuqs. The adapter feeds `nav.params` in and
// reports every URL write as `/settings?...`, which `replace` records, so the
// URL assertions below read the same as when the page called router.replace.
interface UrlWrapperProps {
  children: ReactNode;
}

const UrlWrapper = ({ children }: UrlWrapperProps) => (
  <NuqsTestingAdapter
    hasMemory
    searchParams={nav.params ?? ""}
    onUrlUpdate={({ queryString }) => replace(`/settings${queryString}`)}
  >
    {children}
  </NuqsTestingAdapter>
);

// nuqs writes the URL on a queued timer, so URL assertions wait for it.
const URL_QUEUE_SETTLE_MS = 100;
const settleUrlWrites = () =>
  new Promise((resolve) => setTimeout(resolve, URL_QUEUE_SETTLE_MS));

const render = (ui: ReactElement) => rtlRender(ui, { wrapper: UrlWrapper });

const PANELS = [
  "Profile panel",
  "Account panel",
  "Privacy panel",
  "Team panel",
  "Sending approval panel",
  "Export requests panel",
  "Contact fields panel",
  "Audit log panel",
  "Billing panel",
  "Rewards panel",
];

const GATED_APPROVAL = { requiresApproval: true, grandfathered: false };

const setUrl = (query: string) => {
  nav.params = new URLSearchParams(query);
};

const shownPanels = () => PANELS.filter((p) => screen.queryByText(p));

const navButtons = () =>
  within(
    screen.getByRole("navigation", { name: "Settings sections" })
  ).getAllByRole("button");

const navLabels = () => navButtons().map((b) => b.textContent);

const activeNav = () =>
  navButtons()
    .filter((b) => b.getAttribute("aria-current") === "page")
    .map((b) => b.textContent);

const navButton = (label: string) =>
  within(
    screen.getByRole("navigation", { name: "Settings sections" })
  ).getByRole("button", { name: label });

beforeEach(() => {
  replace.mockReset();
  state.role = null;
  state.approval = undefined;
  state.fieldsSupported = false;
  state.fieldsError = false;
  setUrl("");
});

describe("SettingsPage: default tab", () => {
  it("opens Profile with the Settings heading when the URL has no tab", () => {
    render(<SettingsPage />);
    expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy();
    expect(shownPanels()).toEqual(["Profile panel"]);
    expect(activeNav()).toEqual(["Profile"]);
  });

  it("opens Profile when search params are missing", () => {
    nav.params = null;
    render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Profile panel"]);
  });

  it("opens Profile for an unknown tab", () => {
    setUrl("tab=nonsense");
    render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Profile panel"]);
    expect(activeNav()).toEqual(["Profile"]);
  });
});

describe("SettingsPage: tab from the URL", () => {
  it.each([
    ["profile", "Profile panel", "Profile"],
    ["account", "Account panel", "Account"],
    ["privacy", "Privacy panel", "Privacy & Identity"],
    ["team", "Team panel", "Team & access"],
    ["exports", "Export requests panel", "Export requests"],
    ["rewards", "Rewards panel", "Rewards"],
  ])("shows the %s tab for every role", (tab, panel, label) => {
    setUrl(`tab=${tab}`);
    render(<SettingsPage />);
    expect(shownPanels()).toEqual([panel]);
    expect(activeNav()).toEqual([label]);
  });

  it("ignores other query params when reading the tab", () => {
    setUrl("section=contracts&tab=account&x=1");
    render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Account panel"]);
  });

  it("follows a later change of the tab param", () => {
    setUrl("tab=team");
    const { rerender } = render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Team panel"]);
    setUrl("tab=rewards");
    rerender(<SettingsPage />);
    expect(shownPanels()).toEqual(["Rewards panel"]);
  });
});

describe("SettingsPage: role gating", () => {
  it("shows only the public tabs while the role is unknown", () => {
    render(<SettingsPage />);
    expect(navLabels()).toEqual([
      "Profile",
      "Account",
      "Privacy & Identity",
      "Team & access",
      "Export requests",
      "Rewards",
    ]);
  });

  it.each(["EDITOR", "VIEWER"])(
    "hides Audit log and Billing for %s",
    (role) => {
      state.role = role;
      render(<SettingsPage />);
      expect(navLabels()).not.toContain("Audit log");
      expect(navLabels()).not.toContain("Billing");
    }
  );

  it("shows Audit log but not Billing for an admin", () => {
    state.role = "ADMIN";
    render(<SettingsPage />);
    expect(navLabels()).toContain("Audit log");
    expect(navLabels()).not.toContain("Billing");
  });

  it("shows Audit log and Billing for an owner", () => {
    state.role = "OWNER";
    render(<SettingsPage />);
    expect(navLabels()).toContain("Audit log");
    expect(navLabels()).toContain("Billing");
  });

  it("opens the audit log for an admin and billing for an owner", () => {
    state.role = "ADMIN";
    setUrl("tab=audit");
    const first = render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Audit log panel"]);
    first.unmount();

    state.role = "OWNER";
    setUrl("tab=billing");
    render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Billing panel"]);
  });

  it.each([null, "EDITOR", "VIEWER"])(
    "bounces a billing or audit deep link to Profile for role %s",
    (role) => {
      state.role = role;
      for (const tab of ["billing", "audit"]) {
        setUrl(`tab=${tab}`);
        const { unmount } = render(<SettingsPage />);
        expect(shownPanels()).toEqual(["Profile panel"]);
        expect(activeNav()).toEqual(["Profile"]);
        unmount();
      }
    }
  );

  it("bounces a billing deep link to Profile for an admin", () => {
    state.role = "ADMIN";
    setUrl("tab=billing");
    render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Profile panel"]);
  });

  it("opens a billing deep link once the role resolves to owner", () => {
    setUrl("tab=billing");
    const { rerender } = render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Profile panel"]);
    state.role = "OWNER";
    rerender(<SettingsPage />);
    expect(shownPanels()).toEqual(["Billing panel"]);
    expect(activeNav()).toEqual(["Billing"]);
  });

  it("returns to Profile when the owner role is lost on the billing tab", () => {
    state.role = "OWNER";
    setUrl("tab=billing");
    const { rerender } = render(<SettingsPage />);
    expect(shownPanels()).toEqual(["Billing panel"]);
    state.role = null;
    rerender(<SettingsPage />);
    expect(shownPanels()).toEqual(["Profile panel"]);
    expect(navLabels()).not.toContain("Billing");
  });

  it("does not redirect the URL when it bounces a tab", async () => {
    setUrl("tab=billing");
    render(<SettingsPage />);
    await settleUrlWrites();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("SettingsPage: sending approval tab", () => {
  it("hides the tab and ignores its deep link when the gate does not apply", () => {
    setUrl("tab=sending");
    render(<SettingsPage />);
    expect(navLabels()).not.toContain("Sending approval");
    expect(shownPanels()).toEqual(["Profile panel"]);
  });

  it.each([
    ["not required", { requiresApproval: false, grandfathered: false }],
    ["grandfathered", { requiresApproval: true, grandfathered: true }],
    ["no data", null],
  ])("hides the tab when approval is %s", (_name, approval) => {
    state.approval = approval;
    render(<SettingsPage />);
    expect(navLabels()).not.toContain("Sending approval");
  });

  it("shows the tab and its panel when the gate applies", () => {
    state.approval = GATED_APPROVAL;
    setUrl("tab=sending");
    render(<SettingsPage />);
    expect(navLabels()).toContain("Sending approval");
    expect(shownPanels()).toEqual(["Sending approval panel"]);
    expect(activeNav()).toEqual(["Sending approval"]);
  });

  it("places the tab after Team & access", () => {
    state.approval = GATED_APPROVAL;
    render(<SettingsPage />);
    const labels = navLabels();
    expect(labels.indexOf("Sending approval")).toBe(
      labels.indexOf("Team & access") + 1
    );
  });
});

describe("SettingsPage: contact fields tab", () => {
  it("hides the tab and ignores its deep link while fields are unsupported", () => {
    setUrl("tab=fields");
    render(<SettingsPage />);
    expect(navLabels()).not.toContain("Contact fields");
    expect(shownPanels()).toEqual(["Profile panel"]);
  });

  it("shows the tab and its panel when the backend supports fields", () => {
    state.fieldsSupported = true;
    setUrl("tab=fields");
    render(<SettingsPage />);
    expect(navLabels()).toContain("Contact fields");
    expect(shownPanels()).toEqual(["Contact fields panel"]);
  });

  it("still shows the tab when the read failed, so the panel can retry", () => {
    state.fieldsError = true;
    setUrl("tab=fields");
    render(<SettingsPage />);
    expect(navLabels()).toContain("Contact fields");
    expect(shownPanels()).toEqual(["Contact fields panel"]);
  });
});

describe("SettingsPage: switching tabs", () => {
  it("shows the clicked tab and writes it to the URL", async () => {
    render(<SettingsPage />);
    fireEvent.click(navButton("Team & access"));
    expect(shownPanels()).toEqual(["Team panel"]);
    expect(activeNav()).toEqual(["Team & access"]);
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/settings?tab=team");
  });

  it("keeps other query params and replaces the existing tab value in place", async () => {
    setUrl("tab=account&section=contracts");
    render(<SettingsPage />);
    fireEvent.click(navButton("Privacy & Identity"));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        "/settings?tab=privacy&section=contracts"
      )
    );
  });

  it("appends the tab after existing params when the URL had none", async () => {
    setUrl("section=contracts");
    render(<SettingsPage />);
    fireEvent.click(navButton("Rewards"));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        "/settings?section=contracts&tab=rewards"
      )
    );
  });

  it("writes the tab when search params are missing", async () => {
    nav.params = null;
    render(<SettingsPage />);
    fireEvent.click(navButton("Account"));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/settings?tab=account")
    );
  });

  it("navigates between tabs in sequence", async () => {
    render(<SettingsPage />);
    // nuqs coalesces writes made in the same tick, so let each one land.
    fireEvent.click(navButton("Account"));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    fireEvent.click(navButton("Rewards"));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(2));
    fireEvent.click(navButton("Profile"));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(3));
    expect(shownPanels()).toEqual(["Profile panel"]);
    expect(replace.mock.calls.map((c) => c[0])).toEqual([
      "/settings?tab=account",
      "/settings?tab=rewards",
      "/settings?tab=profile",
    ]);
  });

  it("keeps the clicked tab while the URL tab param is unchanged", () => {
    setUrl("tab=team");
    const { rerender } = render(<SettingsPage />);
    fireEvent.click(navButton("Rewards"));
    rerender(<SettingsPage />);
    expect(shownPanels()).toEqual(["Rewards panel"]);
  });

  it("can switch to the tabs that are only visible for the role", async () => {
    state.role = "OWNER";
    render(<SettingsPage />);
    fireEvent.click(navButton("Billing"));
    expect(shownPanels()).toEqual(["Billing panel"]);
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/settings?tab=billing")
    );
    fireEvent.click(navButton("Audit log"));
    expect(shownPanels()).toEqual(["Audit log panel"]);
  });
});
