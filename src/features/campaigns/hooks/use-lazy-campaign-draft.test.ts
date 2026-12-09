import { act, renderHook, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  UNTITLED_CAMPAIGN_NAME,
  useLazyCampaignDraft,
} from "./use-lazy-campaign-draft";
import { campaignsService } from "@/features/campaigns/campaigns.service";
import type { CampaignFormData } from "@/features/campaigns/validations";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/features/campaigns/campaigns.service", () => ({
  campaignsService: { createCampaign: vi.fn() },
}));

const createCampaign = vi.mocked(campaignsService.createCampaign);

const DEFAULTS: Partial<CampaignFormData> = {
  campaignName: "",
  campaignType: "email-blast",
  channel: "email",
  selectedAudiences: [],
  timezone: "UTC",
};

interface Props {
  campaign?: string;
  step?: number;
}

function setup(initial: Props = {}) {
  return renderHook(
    ({ campaign, step = 1 }: Props) => {
      const form = useForm<CampaignFormData>({ defaultValues: DEFAULTS });
      const currentStepRef = useRef(step);
      currentStepRef.current = step;
      const draft = useLazyCampaignDraft({
        form,
        initialCampaignFromUrl: campaign,
        safeSearchParams: new URLSearchParams(),
        currentStep: step,
        currentStepRef,
      });
      return { form, draft };
    },
    { initialProps: initial }
  );
}

/** Let effects, subscriptions and any pending create settle. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("useLazyCampaignDraft", () => {
  beforeEach(() => {
    createCampaign.mockReset();
    createCampaign.mockResolvedValue({ id: "camp_new" } as never);
    replace.mockReset();
  });

  it("does not create a campaign just because the wizard opened", async () => {
    // The reported bug: every visit to /campaigns/new (Home get-started, the
    // empty state, "Create campaign from segment") wrote an "Untitled
    // campaign" draft.
    const { result } = setup();
    await settle();

    expect(createCampaign).not.toHaveBeenCalled();
    expect(result.current.draft.campaignId).toBeUndefined();
    expect(replace).not.toHaveBeenCalled();
  });

  it("ignores programmatic defaults and URL prefills", async () => {
    const { result } = setup();
    act(() => {
      // What the sender/timezone defaults and the ?segment= preselect do.
      result.current.form.setValue("timezone", "Europe/London", {
        shouldDirty: false,
      });
      result.current.form.setValue("selectedAudiences", ["seg_1"], {
        shouldDirty: false,
      });
      // The ?name=/?subject= prefill passes no options at all.
      result.current.form.setValue("emailSubject", "Hello");
    });
    await settle();

    expect(createCampaign).not.toHaveBeenCalled();
  });

  it("creates the draft once, on the user's first change", async () => {
    const { result } = setup();
    act(() => {
      result.current.form.setValue("campaignName", "Spring drop", {
        shouldDirty: true,
      });
    });
    act(() => {
      result.current.form.setValue("campaignName", "Spring drop 2", {
        shouldDirty: true,
      });
    });

    await waitFor(() =>
      expect(result.current.draft.campaignId).toBe("camp_new")
    );
    expect(createCampaign).toHaveBeenCalledTimes(1);
    expect(createCampaign).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Spring drop", status: "draft" })
    );
    expect(replace).toHaveBeenCalledWith(
      "/campaigns/new?campaign=camp_new&step=1"
    );
  });

  it("shares one in-flight create between concurrent callers (Continue)", async () => {
    const { result } = setup();
    let ids: (string | undefined)[] = [];
    await act(async () => {
      ids = await Promise.all([
        result.current.draft.ensureCampaign(),
        result.current.draft.ensureCampaign(),
      ]);
    });

    expect(ids).toEqual(["camp_new", "camp_new"]);
    expect(createCampaign).toHaveBeenCalledTimes(1);
    expect(createCampaign).toHaveBeenCalledWith(
      expect.objectContaining({ name: UNTITLED_CAMPAIGN_NAME })
    );
  });

  it("creates the draft when the user moves past the first step", async () => {
    const { result, rerender } = setup();
    await settle();
    expect(createCampaign).not.toHaveBeenCalled();

    rerender({ step: 2 });
    await waitFor(() =>
      expect(result.current.draft.campaignId).toBe("camp_new")
    );
    expect(createCampaign).toHaveBeenCalledTimes(1);
  });

  it("never creates when editing an existing campaign", async () => {
    const { result } = setup({ campaign: "camp_1", step: 2 });
    act(() => {
      result.current.form.setValue("campaignName", "Edited", {
        shouldDirty: true,
      });
    });
    let id: string | undefined;
    await act(async () => {
      id = await result.current.draft.ensureCampaign();
    });

    expect(id).toBe("camp_1");
    expect(createCampaign).not.toHaveBeenCalled();
  });

  it("surfaces a failed create and retries only on request", async () => {
    createCampaign.mockRejectedValueOnce(new Error("boom"));
    const { result } = setup();
    act(() => {
      result.current.form.setValue("campaignName", "A", { shouldDirty: true });
    });
    await waitFor(() =>
      expect(result.current.draft.bootstrapError).toBe("boom")
    );

    // More typing does not hammer the API after a failure.
    act(() => {
      result.current.form.setValue("campaignName", "AB", { shouldDirty: true });
    });
    await settle();
    expect(createCampaign).toHaveBeenCalledTimes(1);

    act(() => result.current.draft.retryBootstrap());
    await waitFor(() =>
      expect(result.current.draft.campaignId).toBe("camp_new")
    );
    expect(result.current.draft.bootstrapError).toBeNull();
    expect(createCampaign).toHaveBeenCalledTimes(2);
  });
});
