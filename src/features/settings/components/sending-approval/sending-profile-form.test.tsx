import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SendingProfileForm } from "./sending-profile-form";
import type { SendingApproval } from "@/settings/contracts";
import {
  sendingApprovalKeys,
  sendingApprovalService,
  toSendingApproval,
} from "@/settings/sending-approval.service";

vi.mock("@/settings/sending-approval.service", async (orig) => {
  const actual = await orig<Record<string, unknown>>();
  return {
    ...actual,
    sendingApprovalService: { get: vi.fn(), update: vi.fn() },
  };
});

vi.mock("@/lib/utils", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  getSelectedOrganizationId: () => "org_1",
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockedUpdate = vi.mocked(sendingApprovalService.update);

const approval = (
  over: Record<string, unknown> = {},
  profile: Record<string, unknown> = {}
): SendingApproval =>
  toSendingApproval({
    status: "pending_review",
    tier: "standard",
    requiresApproval: true,
    grandfathered: false,
    limits: {},
    profile,
    missing: ["website"],
    review: {},
    ...over,
  });

const renderForm = (a: SendingApproval = approval(), canEdit = true) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <SendingProfileForm approval={a} canEdit={canEdit} />
    </QueryClientProvider>
  );
  return { queryClient, ...utils };
};

const field = (label: string | RegExp) => screen.getByLabelText(label);
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const saveButton = () =>
  screen.getByRole("button", { name: /Save and submit|Submit again|Saving/ });

const WEBSITE = "Website";
const OPT_IN = /How do people opt in/;
const VOLUME = /Emails you expect to send a month/;

describe("SendingProfileForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUpdate.mockResolvedValue(approval({ missing: [] }));
  });

  it("renders an empty form with save disabled and no field errors", () => {
    renderForm();

    expect(field(WEBSITE)).toHaveValue("");
    expect(field(OPT_IN)).toHaveValue("");
    expect(field(VOLUME)).toHaveValue("");
    expect(screen.getByRole("radio", { name: "A saved design" })).toBeChecked();
    expect(screen.getByLabelText("Design ID")).toHaveValue("");
    expect(saveButton()).toHaveTextContent("Save and submit");
    expect(saveButton()).toBeDisabled();
    expect(screen.queryByText(/Enter a full URL/)).toBeNull();
  });

  it("seeds every field from the saved profile", () => {
    renderForm(
      approval(
        {},
        {
          website: "https://acme.xyz",
          projectType: "wallet",
          optInSource: "A signup form with confirmation",
          sampleDesignId: "design_9",
          expectedMonthlyVolume: 20000,
        }
      )
    );

    expect(field(WEBSITE)).toHaveValue("https://acme.xyz");
    expect(field(OPT_IN)).toHaveValue("A signup form with confirmation");
    expect(field(VOLUME)).toHaveValue("20000");
    expect(screen.getByLabelText("Design ID")).toHaveValue("design_9");
    expect(screen.getByRole("combobox")).toHaveTextContent("Wallet");
    expect(saveButton()).toBeEnabled();
  });

  it("starts in paste-HTML mode with a replace hint when HTML is already saved", () => {
    renderForm(approval({}, { hasSampleHtml: true }));

    expect(screen.getByRole("radio", { name: "Paste HTML" })).toBeChecked();
    expect(screen.getByLabelText("Sample email HTML")).toHaveValue("");
    expect(
      screen.getByText(/Paste new HTML only to replace it/)
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Design ID")).toBeNull();
  });

  it("stays in design mode when both a design id and HTML are saved", () => {
    renderForm(
      approval({}, { hasSampleHtml: true, sampleDesignId: "design_9" })
    );

    expect(screen.getByRole("radio", { name: "A saved design" })).toBeChecked();
    expect(screen.queryByText(/Paste new HTML only to replace it/)).toBeNull();
  });

  it("flags an invalid website and blocks saving", () => {
    renderForm();

    type(WEBSITE, "example.xyz");

    expect(
      screen.getByText("Enter a full URL, like https://example.xyz")
    ).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it("rejects non-http website schemes", () => {
    renderForm();

    type(WEBSITE, "ftp://example.xyz");

    expect(screen.getByText(/Enter a full URL/)).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it("accepts http and https websites", () => {
    renderForm();

    type(WEBSITE, "http://example.xyz");
    expect(screen.queryByText(/Enter a full URL/)).toBeNull();
    expect(saveButton()).toBeEnabled();

    type(WEBSITE, "https://example.xyz");
    expect(saveButton()).toBeEnabled();
  });

  it("flags an opt-in description shorter than 10 characters", () => {
    renderForm();

    type(OPT_IN, "too short");

    expect(screen.getByText("Use 10 to 2,000 characters.")).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();

    type(OPT_IN, "just long enough");
    expect(screen.queryByText("Use 10 to 2,000 characters.")).toBeNull();
    expect(saveButton()).toBeEnabled();
  });

  it("caps the opt-in description at 2000 characters in the markup", () => {
    renderForm();

    expect(field(OPT_IN)).toHaveAttribute("maxlength", "2000");
  });

  it.each(["12.5", "-3", "abc", "1e", "NaN"])(
    "flags %s as an invalid monthly volume",
    (value) => {
      renderForm();

      type(VOLUME, value);

      expect(screen.getByText("Enter a whole number.")).toBeInTheDocument();
      expect(saveButton()).toBeDisabled();
    }
  );

  it("accepts a whole number, including zero", () => {
    renderForm();

    type(VOLUME, "0");

    expect(screen.queryByText("Enter a whole number.")).toBeNull();
    expect(saveButton()).toBeEnabled();
  });

  it("keeps save disabled when every field is blank or whitespace", () => {
    renderForm();

    type(WEBSITE, "   ");
    type(OPT_IN, "   ");
    type(VOLUME, "  ");

    expect(saveButton()).toBeDisabled();
  });

  it("ignores a submit while the form is invalid", () => {
    renderForm();
    type(WEBSITE, "nope");

    const form = saveButton().closest("form") as HTMLFormElement;
    fireEvent.submit(form);

    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("submits only the filled fields, trimmed, with the volume as a number", async () => {
    renderForm();
    type(WEBSITE, "  https://acme.xyz  ");
    type(OPT_IN, "  A signup form on our site  ");
    type(VOLUME, " 20000 ");
    type("Design ID", "  design_1 ");

    fireEvent.click(saveButton());

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    expect(mockedUpdate).toHaveBeenCalledWith({
      website: "https://acme.xyz",
      optInSource: "A signup form on our site",
      sampleDesignId: "design_1",
      expectedMonthlyVolume: 20000,
    });
  });

  it("submits a single filled field alone, never blanks for the rest", async () => {
    renderForm();
    type(WEBSITE, "https://acme.xyz");

    fireEvent.click(saveButton());

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    expect(mockedUpdate).toHaveBeenCalledWith({ website: "https://acme.xyz" });
  });

  it("sends the saved profile values when nothing was edited", async () => {
    renderForm(
      approval(
        {},
        {
          website: "https://acme.xyz",
          projectType: "nft",
          expectedMonthlyVolume: 5,
        }
      )
    );

    fireEvent.click(saveButton());

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    expect(mockedUpdate).toHaveBeenCalledWith({
      website: "https://acme.xyz",
      projectType: "nft",
      expectedMonthlyVolume: 5,
    });
  });

  it("sends pasted HTML instead of the design id when the HTML mode is chosen", async () => {
    renderForm();
    type("Design ID", "design_1");
    fireEvent.click(screen.getByRole("radio", { name: "Paste HTML" }));
    fireEvent.change(screen.getByLabelText("Sample email HTML"), {
      target: { value: "  <p>hello</p> " },
    });

    fireEvent.click(saveButton());

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    expect(mockedUpdate).toHaveBeenCalledWith({ sampleHtml: "<p>hello</p>" });
  });

  it("drops the pasted HTML when switching back to a saved design", async () => {
    renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "Paste HTML" }));
    fireEvent.change(screen.getByLabelText("Sample email HTML"), {
      target: { value: "<p>hello</p>" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "A saved design" }));
    type("Design ID", "design_2");

    fireEvent.click(saveButton());

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    expect(mockedUpdate).toHaveBeenCalledWith({ sampleDesignId: "design_2" });
  });

  it("lists the project types and sends the chosen one", async () => {
    renderForm();

    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveTextContent("Choose one");
    fireEvent.keyDown(trigger, { key: "Enter" });
    const options = await screen.findAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([
      "Protocol or dApp",
      "Exchange",
      "Wallet",
      "NFT project",
      "Token launch, airdrop or presale",
      "Something else",
    ]);
    fireEvent.click(screen.getByRole("option", { name: "Exchange" }));
    fireEvent.click(saveButton());

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    expect(mockedUpdate).toHaveBeenCalledWith({ projectType: "exchange" });
  });

  it("submits on Enter from the form (native submit)", async () => {
    renderForm();
    type(WEBSITE, "https://acme.xyz");

    fireEvent.submit(saveButton().closest("form") as HTMLFormElement);

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
  });

  it("confirms a complete submission and writes the result into the cache", async () => {
    const next = approval({ missing: [], status: "pending_review" });
    mockedUpdate.mockResolvedValue(next);
    const { queryClient } = renderForm();
    type(WEBSITE, "https://acme.xyz");

    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Sending profile submitted for review."
      )
    );
    expect(
      queryClient.getQueryData(sendingApprovalKeys.detail("org_1"))
    ).toEqual(next);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("says details are still missing when the saved profile is incomplete", async () => {
    mockedUpdate.mockResolvedValue(approval({ missing: ["sampleEmail"] }));
    renderForm();
    type(WEBSITE, "https://acme.xyz");

    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Saved. A few details are still missing."
      )
    );
  });

  it("disables saving and shows progress while the request is pending", async () => {
    let resolveUpdate: (value: SendingApproval) => void = () => undefined;
    mockedUpdate.mockReturnValue(
      new Promise<SendingApproval>((resolve) => {
        resolveUpdate = resolve;
      })
    );
    renderForm();
    type(WEBSITE, "https://acme.xyz");

    fireEvent.click(saveButton());

    const pending = await screen.findByRole("button", { name: "Saving…" });
    expect(pending).toBeDisabled();
    fireEvent.submit(pending.closest("form") as HTMLFormElement);
    expect(mockedUpdate).toHaveBeenCalledTimes(1);

    resolveUpdate(approval({ missing: [] }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(
      await screen.findByRole("button", { name: "Save and submit" })
    ).toBeEnabled();
  });

  it("shows the server message, keeps the typed values and skips the success toast on failure", async () => {
    mockedUpdate.mockRejectedValue(new Error("That website is unreachable."));
    const { queryClient } = renderForm();
    type(WEBSITE, "https://acme.xyz");
    type(OPT_IN, "A signup form on our site");

    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("That website is unreachable.")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(field(WEBSITE)).toHaveValue("https://acme.xyz");
    expect(field(OPT_IN)).toHaveValue("A signup form on our site");
    expect(
      queryClient.getQueryData(sendingApprovalKeys.detail("org_1"))
    ).toBeUndefined();
    await waitFor(() => expect(saveButton()).toBeEnabled());
  });

  it("stringifies a non-Error rejection for the toast", async () => {
    mockedUpdate.mockRejectedValue("rate limited");
    renderForm();
    type(WEBSITE, "https://acme.xyz");

    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("rate limited")
    );
  });

  it("offers Submit again for a rejected workspace", () => {
    renderForm(
      approval({ status: "rejected" }, { website: "https://acme.xyz" })
    );

    expect(screen.getByRole("button", { name: "Submit again" })).toBeEnabled();
  });

  it("is read-only for members who cannot edit", () => {
    renderForm(approval({}, { website: "https://acme.xyz" }), false);

    expect(field(WEBSITE)).toBeDisabled();
    expect(field(OPT_IN)).toBeDisabled();
    expect(field(VOLUME)).toBeDisabled();
    expect(screen.getByRole("combobox")).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Paste HTML" })).toBeDisabled();
    expect(screen.getByLabelText("Design ID")).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Save|Submit/ })).toBeNull();
    expect(
      screen.getByText("Only an owner or admin can change the sending profile.")
    ).toBeInTheDocument();
  });

  it("never saves for a read-only member, even on a form submit", () => {
    const { container } = renderForm(
      approval({}, { website: "https://acme.xyz" }),
      false
    );

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    expect(mockedUpdate).not.toHaveBeenCalled();
  });
});
