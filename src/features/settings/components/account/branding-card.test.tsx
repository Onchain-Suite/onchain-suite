import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BrandingCard } from "./branding-card";
import { accountKeys } from "@/settings/account.queries";

const org = vi.hoisted(() => ({ id: "org-1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({
    organizationId: org.id,
    orgHeaders: org.id
      ? { "x-org-id": org.id, "x-onchain-silent-error": "1" }
      : undefined,
  }),
}));
const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));
const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: api }));
const upload = vi.hoisted(() => ({
  onUploaded: undefined as undefined | (() => unknown),
  type: undefined as string | undefined,
}));
interface LogoUploadStubProps {
  showLogoUploadModal: boolean;
  logoUploadType: string;
  onUploaded?: () => unknown;
}
vi.mock("@/settings/components/logo-upload", () => ({
  default: (props: LogoUploadStubProps) => {
    upload.onUploaded = props.onUploaded;
    upload.type = props.logoUploadType;
    return props.showLogoUploadModal ? <p>Logo upload open</p> : null;
  },
}));

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <BrandingCard />
    </QueryClientProvider>
  );
  return { client, invalidate };
}

const LOGO = "https://cdn.test/logo.png";
const editLogo = () => screen.getByRole("button", { name: "Edit logo" });
const swatch = () => screen.getByRole("button", { name: "Edit accent colour" });
const editText = () => screen.getByRole("button", { name: /^Edit$|^Saving…$/ });

/** Open the picker, type a colour and press Save color (no artificial delay). */
async function pickColor(color: string) {
  fireEvent.click(swatch());
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByRole("textbox"), {
    target: { value: color },
  });
  await act(async () => {
    fireEvent.click(within(dialog).getByRole("button", { name: "Save color" }));
  });
}

describe("BrandingCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org-1";
    api.get.mockResolvedValue({
      data: { logoUrl: LOGO, brandColor: "#10b981" },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reads the branding for the selected organization", async () => {
    renderCard();

    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(1));
    expect(api.get).toHaveBeenCalledWith("/organization/branding", {
      headers: { "x-org-id": "org-1", "x-onchain-silent-error": "1" },
    });
  });

  it("shows the custom logo and the saved accent colour", async () => {
    renderCard();

    const img = await screen.findByAltText("Organization logo");
    expect(img).toHaveAttribute("src", LOGO);
    expect(screen.getByText("Custom logo")).toBeInTheDocument();
    expect(screen.getByText("#10b981")).toBeInTheDocument();
    expect(swatch()).toHaveStyle({ backgroundColor: "#10b981" });
  });

  it("falls back to the product mark and the default accent when nothing is saved", async () => {
    api.get.mockResolvedValue({ data: {} });
    renderCard();

    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(await screen.findByText("Onchain Suite mark")).toBeInTheDocument();
    expect(screen.queryByAltText("Organization logo")).toBeNull();
    expect(screen.getByText("#FF6828")).toBeInTheDocument();
  });

  it("falls back to the default accent when the saved colour is not a hex value", async () => {
    api.get.mockResolvedValue({ data: { logoUrl: LOGO, brandColor: "blue" } });
    renderCard();

    await screen.findByAltText("Organization logo");
    expect(screen.getByText("#FF6828")).toBeInTheDocument();
  });

  it("shows the defaults while loading and when loading fails", async () => {
    api.get.mockRejectedValue(new Error("boom"));
    renderCard();

    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(screen.getByText("Onchain Suite mark")).toBeInTheDocument();
    expect(screen.getByText("#FF6828")).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("does not fetch and locks every control with no organization", () => {
    org.id = null;
    renderCard();

    expect(api.get).not.toHaveBeenCalled();
    expect(editLogo()).toBeDisabled();
    expect(swatch()).toBeDisabled();
    expect(editText()).toBeDisabled();
  });

  it("opens the primary logo uploader from Edit logo", async () => {
    renderCard();
    await screen.findByAltText("Organization logo");
    expect(screen.queryByText("Logo upload open")).toBeNull();

    fireEvent.click(editLogo());

    expect(screen.getByText("Logo upload open")).toBeInTheDocument();
    expect(upload.type).toBe("primary");
  });

  it("refetches the branding after a logo upload", async () => {
    const { invalidate } = renderCard();
    await screen.findByAltText("Organization logo");
    api.get.mockResolvedValue({
      data: { logoUrl: "https://cdn.test/new.png", brandColor: "#10b981" },
    });

    await act(async () => {
      await upload.onUploaded?.();
    });

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: accountKeys.branding("org-1"),
    });
    await waitFor(() =>
      expect(screen.getByAltText("Organization logo")).toHaveAttribute(
        "src",
        "https://cdn.test/new.png"
      )
    );
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it("opens the colour picker from the swatch and from the Edit link", async () => {
    renderCard();
    await screen.findByAltText("Organization logo");

    fireEvent.click(swatch());
    let dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText("Choose primary color")
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(editText());
    dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText("Choose primary color")
    ).toBeInTheDocument();
  });

  it("opens the picker on the saved accent, not the default it started with", async () => {
    renderCard();
    await screen.findByAltText("Organization logo");

    fireEvent.click(swatch());

    expect(within(screen.getByRole("dialog")).getByRole("textbox")).toHaveValue(
      "#10b981"
    );
  });

  it("saves a typed colour as uppercase #RRGGBB", async () => {
    api.put.mockResolvedValue({ data: {} });
    renderCard();
    await screen.findByAltText("Organization logo");

    await pickColor("abc");

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/organization/branding/colors",
        { brandColor: "#AABBCC" },
        expect.anything()
      )
    );
  });

  it("does not save text that is not a hex colour", async () => {
    renderCard();
    await screen.findByAltText("Organization logo");

    await pickColor("not a color");

    expect(api.put).not.toHaveBeenCalled();
    expect(
      within(screen.getByRole("dialog")).getByRole("alert")
    ).toBeInTheDocument();
  });

  it("does not save when the picker is cancelled", async () => {
    renderCard();
    await screen.findByAltText("Organization logo");

    fireEvent.click(swatch());
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" })
    );

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.put).not.toHaveBeenCalled();
  });

  it("saves the picked colour, toasts and refetches the branding", async () => {
    api.put.mockResolvedValue({ data: {} });
    const { invalidate } = renderCard();
    await screen.findByAltText("Organization logo");
    api.get.mockResolvedValue({
      data: { logoUrl: LOGO, brandColor: "#112233" },
    });

    await pickColor("#112233");

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Accent colour updated")
    );
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(api.put).toHaveBeenCalledWith(
      "/organization/branding/colors",
      { brandColor: "#112233" },
      { headers: { "x-org-id": "org-1", "x-onchain-silent-error": "1" } }
    );
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: accountKeys.branding("org-1"),
    });
    expect(await screen.findByText("#112233")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it("shows Saving and locks the accent controls while the colour is being saved", async () => {
    let finish: (v: unknown) => void = () => undefined;
    api.put.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    await screen.findByAltText("Organization logo");

    await pickColor("#112233");

    await waitFor(() => expect(editText()).toHaveTextContent("Saving…"));
    expect(editText()).toBeDisabled();
    expect(swatch()).toBeDisabled();

    finish({ data: {} });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("toasts the error and does not refetch when the colour save is rejected", async () => {
    api.put.mockRejectedValue(new Error("Invalid colour"));
    const { invalidate } = renderCard();
    await screen.findByAltText("Organization logo");

    await pickColor("#112233");

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Invalid colour")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(screen.getByText("#10b981")).toBeInTheDocument();
    expect(swatch()).toBeEnabled();
  });

  it("uses a generic toast when the colour save is rejected without an Error", async () => {
    api.put.mockRejectedValue("nope");
    renderCard();
    await screen.findByAltText("Organization logo");

    await pickColor("#112233");

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't update the accent colour"
      )
    );
  });
});
