import { beforeEach, describe, expect, it, vi } from "vitest";

import { persistCampaignContent } from "./persist-campaign-content";
import type { CampaignFormData } from "@/campaigns/validations";

const svc = vi.hoisted(() => ({
  ensureChannels: vi.fn(),
  updateContent: vi.fn(),
  setTemplate: vi.fn(),
  setPushContent: vi.fn(),
  setTelegramContent: vi.fn(),
  setDiscordContent: vi.fn(),
  setWhatsappContent: vi.fn(),
  setSmsContent: vi.fn(),
  setXContent: vi.fn(),
  setFarcasterContent: vi.fn(),
}));

vi.mock("@/campaigns/campaigns.service", () => ({ campaignsService: svc }));

const form = (values: Partial<CampaignFormData>) => values as CampaignFormData;

describe("persistCampaignContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const fn of Object.values(svc)) fn.mockResolvedValue({});
  });

  it("writes email content then the template", async () => {
    await persistCampaignContent(
      "c1",
      form({
        channel: "email",
        emailSubject: "S",
        useReplyTo: false,
        replyToEmail: "r@x.com",
        selectedTemplate: "t1",
      })
    );
    expect(svc.updateContent).toHaveBeenCalledWith(
      "c1",
      expect.objectContaining({
        subject: "S",
        senderName: "",
        senderIdentityId: null,
        replyToEmail: undefined,
      })
    );
    expect(svc.setTemplate).toHaveBeenCalledWith("c1", { templateId: "t1" });
    expect(svc.setPushContent).not.toHaveBeenCalled();
  });

  it("skips the template when none is selected", async () => {
    await persistCampaignContent("c1", form({ channel: "email" }));
    expect(svc.setTemplate).not.toHaveBeenCalled();
  });

  it("sends in-app push through its own endpoint", async () => {
    await persistCampaignContent(
      "c1",
      form({ channel: "in-app-push", emailSubject: "T", pushBody: "B" })
    );
    expect(svc.setPushContent).toHaveBeenCalledWith(
      "c1",
      expect.objectContaining({ title: "T", body: "B" })
    );
    expect(svc.updateContent).not.toHaveBeenCalled();
  });

  it("enables the channel before writing WhatsApp content, tolerating failure", async () => {
    svc.ensureChannels.mockRejectedValueOnce(new Error("boom"));
    await persistCampaignContent(
      "c1",
      form({ channel: "whatsapp", whatsappTemplateName: " promo " })
    );
    expect(svc.ensureChannels).toHaveBeenCalledWith("c1", ["whatsapp"]);
    expect(svc.setWhatsappContent).toHaveBeenCalledWith("c1", {
      templateName: "promo",
      languageCode: "en_US",
    });
  });
});
