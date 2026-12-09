import { act, renderHook, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  UNTITLED_CAMPAIGN_NAME,
  useCampaignBootstrap,
} from "./use-campaign-bootstrap";
import { campaignsService } from "@/campaigns/campaigns.service";
import { CAMPAIGN_FORM_DEFAULTS } from "@/campaigns/constants/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/campaigns/campaigns.service", () => ({
  campaignsService: { createCampaign: vi.fn() },
}));

const createCampaign = vi.mocked(campaignsService.createCampaign);

interface Props {
  campaign?: string;
  step?: number;
}

function setup(initial: Props = {}) {
  return renderHook(
    ({ campaign, step = 1 }: Props) => {
      const form = useForm<CampaignFormData>({
        defaultValues: CAMPAIGN_FORM_DEFAULTS,
      });
      const currentStepRef = useRef(step);
      currentStepRef.current = step;
      const bootstrap = useCampaignBootstrap({
        form,
        initialCampaignFromUrl: campaign,
        safeSearchParams: new URLSearchParams(),
        currentStep: step,
        currentStepRef,
      });
      return { form, bootstrap };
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

describe("useCampaignBootstrap", () => {
  beforeEach(() => {
    createCampaign.mockReset();
    createCampaign.mockResolvedValue({ id: "camp_new" } as never);
    replace.mockReset();
  });

  it("does not create a campaign just because the wizard opened", async () => {
    // The reported bug: every visit to /campaigns/new (after signup, after
    // "Create campaign from segment") wrote an "Untitled campaign" draft.
    const { result } = setup();
    await settle();

    expect(createCampaign).not.toHaveBeenCalled();
    expect(result.current.bootstrap.campaignId).toBeUndefined();
    expect(replace).not.toHaveBeenCalled();
  });

  it("ignores programmatic defaults and URL prefills", async () => {
    const { result } = setup();
    act(() => {
      // What FormDefaultsSync and the ?segment= prefill do.
      result.current.form.setValue("timezone", "Europe/London", {
        shouldDirty: false,
      });
      result.current.form.setValue("selectedAudiences", ["seg_1"], {
        shouldDirty: false,
      });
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
      expect(result.current.bootstrap.campaignId).toBe("camp_new")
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
        result.current.bootstrap.ensureCampaign(),
        result.current.bootstrap.ensureCampaign(),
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
      expect(result.current.bootstrap.campaignId).toBe("camp_new")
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
      id = await result.current.bootstrap.ensureCampaign();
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
      expect(result.current.bootstrap.bootstrapError).toBe("boom")
    );

    // More typing does not hammer the API after a failure.
    act(() => {
      result.current.form.setValue("campaignName", "AB", { shouldDirty: true });
    });
    await settle();
    expect(createCampaign).toHaveBeenCalledTimes(1);

    act(() => result.current.bootstrap.retryBootstrap());
    await waitFor(() =>
      expect(result.current.bootstrap.campaignId).toBe("camp_new")
    );
    expect(result.current.bootstrap.bootstrapError).toBeNull();
    expect(createCampaign).toHaveBeenCalledTimes(2);
  });
});
