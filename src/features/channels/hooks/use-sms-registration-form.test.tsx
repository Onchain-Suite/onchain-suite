import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EMPTY_SUBMISSION } from "../constants/sms-registration";
import { useSmsRegistrationForm } from "./use-sms-registration-form";
import { connectionsService } from "@/integrations";

vi.mock("@/integrations/connections.service", () => ({
  connectionsService: { smsA2pSubmit: vi.fn() },
}));
const toastMock = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMock }));

const submit = vi.mocked(connectionsService.smsA2pSubmit);

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { mutations: { retry: 0 } } })}
  >
    {children}
  </QueryClientProvider>
);

const setup = () => {
  const onSubmitted = vi.fn();
  const onClose = vi.fn();
  const hook = renderHook(
    () =>
      useSmsRegistrationForm({ organizationId: "org_1", onSubmitted, onClose }),
    { wrapper }
  );
  return { ...hook, onSubmitted, onClose };
};

type FormHook = ReturnType<typeof setup>["result"];

const fillValid = (result: FormHook) => {
  act(() => {
    result.current.setEmail("ops@acme.xyz");
    result.current.setBusiness({
      name: "Acme",
      idNumber: "1",
      websiteUrl: "https://acme.xyz",
    });
    result.current.setRepresentative({
      firstName: "A",
      lastName: "B",
      email: "a@b.co",
      phone: "+1",
      title: "CEO",
    });
    result.current.setAddress({
      street: "1",
      city: "c",
      region: "r",
      postalCode: "9",
    });
    result.current.setCampaign({
      description: "d".repeat(40),
      messageFlow: "m".repeat(40),
      samples: [
        "Acme rewards are ready now. Reply STOP.",
        "Acme staking v2 is live today, yes.",
      ],
    });
  });
};

describe("useSmsRegistrationForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows problems and does not submit an incomplete form", () => {
    const { result } = setup();
    act(() => result.current.onSubmit());
    expect(result.current.shown).toContain("Legal business name is required.");
    expect(submit).not.toHaveBeenCalled();
  });

  it("updates sections, regions and samples", () => {
    const { result } = setup();
    act(() => {
      result.current.setBusiness({ name: "Acme" });
      result.current.toggleRegion("EUROPE", true);
      result.current.addSample();
      result.current.setSample(2, "third");
      result.current.setBrandType("STANDARD");
    });
    expect(result.current.form.business.name).toBe("Acme");
    expect(result.current.form.business.regions).toContain("EUROPE");
    expect(result.current.form.campaign.samples[2]).toBe("third");
    expect(result.current.form.brandType).toBe("STANDARD");
  });

  it("keeps setter identities stable across renders", () => {
    const { result } = setup();
    const before = result.current.setBusiness;
    act(() => result.current.setBusiness({ name: "x" }));
    expect(result.current.setBusiness).toBe(before);
  });

  it("reports an error toast and stays open when the submit fails", async () => {
    submit.mockRejectedValue(new Error("Carrier said no"));
    const { result, onClose, onSubmitted } = setup();
    fillValid(result);
    act(() => result.current.onSubmit());
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Carrier said no")
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(onSubmitted).not.toHaveBeenCalled();
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        address: expect.objectContaining({ country: "US" }),
      }),
      "org_1"
    );
  });

  it("keeps what the user typed when the submit fails", async () => {
    submit.mockRejectedValue(new Error("Carrier said no"));
    const { result } = setup();
    fillValid(result);
    act(() => result.current.onSubmit());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
    expect(result.current.form.business.name).toBe("Acme");
    expect(result.current.form.email).toBe("ops@acme.xyz");
  });

  it("clears the form after a successful submit", async () => {
    submit.mockResolvedValue({ available: true } as never);
    const { result, onClose, onSubmitted } = setup();
    fillValid(result);
    act(() => result.current.onSubmit());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onSubmitted).toHaveBeenCalled();
    expect(result.current.form).toEqual(EMPTY_SUBMISSION);
    expect(result.current.shown).toEqual([]);
  });
});
