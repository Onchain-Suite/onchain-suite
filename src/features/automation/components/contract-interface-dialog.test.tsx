import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import {
  ContractInterfaceDialog,
  InterfaceSubmittedBadge,
} from "./contract-interface-dialog";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("../automation.service", () => ({
  automationService: { submitContractInterface: vi.fn() },
}));

const submit = vi.mocked(automationService.submitContractInterface);

const ABI = [
  { type: "event", name: "Transfer", inputs: [] },
  { type: "event", name: "Approval", inputs: [] },
  { type: "function", name: "mint" },
];

interface Over {
  chain?: string;
  address?: string;
  label?: string;
  organizationId?: string;
  onSubmitted?: () => void;
}

const renderDialog = (over: Over = {}) => {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const onOpenChange = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <ContractInterfaceDialog
        open
        onOpenChange={onOpenChange}
        chain={over.chain ?? "base"}
        address={over.address ?? "0xabc"}
        label={over.label}
        organizationId={over.organizationId}
        onSubmitted={over.onSubmitted}
      />
    </QueryClientProvider>
  );
  return { invalidate, onOpenChange };
};

const box = () => screen.getByRole("textbox") as HTMLTextAreaElement;
const type = (v: string) => fireEvent.change(box(), { target: { value: v } });
const saveBtn = () =>
  screen.getByRole("button", {
    name: /Save interface|Saving/,
  }) as HTMLButtonElement;
const formatBtn = () =>
  screen.getByRole("button", { name: "Format" }) as HTMLButtonElement;

describe("ContractInterfaceDialog", () => {
  beforeEach(() => {
    submit.mockReset();
    vi.mocked(toast.error).mockReset();
    vi.mocked(toast.success).mockReset();
  });

  it("starts empty with save and format disabled, and no verdict", () => {
    renderDialog();
    expect(screen.getByText("Submit ABI")).toBeTruthy();
    expect(box().value).toBe("");
    expect(saveBtn().disabled).toBe(true);
    expect(formatBtn().disabled).toBe(true);
  });

  it("shows the address and the optional label", () => {
    renderDialog({ label: "My token", address: "0xdead" });
    expect(screen.getByText("0xdead")).toBeTruthy();
    expect(screen.getByText(/My token ·/)).toBeTruthy();
  });

  it("titles a solana chain IDL, case-insensitively", () => {
    renderDialog({ chain: "Solana-mainnet" });
    expect(screen.getByText("Submit IDL")).toBeTruthy();
    expect(screen.getByText(/Anchor IDL/)).toBeTruthy();
  });

  it("treats every other chain as an ABI", () => {
    renderDialog({ chain: "ethereum" });
    expect(screen.getByText("Submit ABI")).toBeTruthy();
  });

  it("reports the JSON error and keeps save disabled", () => {
    renderDialog();
    type("[{");
    expect(saveBtn().disabled).toBe(true);
    expect(formatBtn().disabled).toBe(true);
    expect(
      document.querySelector("p.text-error")?.textContent?.length
    ).toBeGreaterThan(0);
  });

  it("rejects an ABI that is not an array", () => {
    renderDialog();
    type('{"foo": 1}');
    expect(
      screen.getByText(
        'An EVM ABI is a JSON array of fragments, or {"abi": [...]}.'
      )
    ).toBeTruthy();
    expect(saveBtn().disabled).toBe(true);
  });

  it("rejects an ABI with no events", () => {
    renderDialog();
    type(JSON.stringify([{ type: "function", name: "mint" }]));
    expect(
      screen.getByText(
        "That ABI has no events. Automations trigger on events, so check you pasted the right contract."
      )
    ).toBeTruthy();
    expect(saveBtn().disabled).toBe(true);
  });

  it("counts events in an ABI array, plural", () => {
    renderDialog();
    type(JSON.stringify(ABI));
    expect(screen.getByText("2 events found")).toBeTruthy();
    expect(saveBtn().disabled).toBe(false);
    expect(formatBtn().disabled).toBe(false);
  });

  it("counts one event in singular and accepts {abi: [...]}", () => {
    renderDialog();
    type(JSON.stringify({ abi: [ABI[0]] }));
    expect(screen.getByText("1 event found")).toBeTruthy();
  });

  it("reads a JS literal and says it is saved as JSON", () => {
    renderDialog();
    type("export const abi = [{ type: 'event', name: 'Transfer' }] as const;");
    expect(screen.getByText(/1 event found/)).toBeTruthy();
    expect(
      screen.getByText(/read as a JavaScript literal, saved as JSON/)
    ).toBeTruthy();
    expect(saveBtn().disabled).toBe(false);
  });

  it("does not show the literal note for plain JSON", () => {
    renderDialog();
    type(JSON.stringify(ABI));
    expect(screen.queryByText(/JavaScript literal/)).toBeNull();
  });

  it("formats a valid paste as indented JSON", () => {
    renderDialog();
    type(JSON.stringify([ABI[0]]));
    fireEvent.click(formatBtn());
    expect(box().value).toBe(JSON.stringify([ABI[0]], null, 2));
  });

  it("rewrites a JS literal as JSON on format", () => {
    renderDialog();
    type("[{ type: 'event', name: 'T' }]");
    fireEvent.click(formatBtn());
    expect(box().value).toBe(
      JSON.stringify([{ type: "event", name: "T" }], null, 2)
    );
  });

  it("validates a solana IDL by events and instructions", () => {
    renderDialog({ chain: "solana" });
    type(JSON.stringify({ events: [{}], instructions: [{}, {}] }));
    expect(screen.getByText("1 event, 2 instructions")).toBeTruthy();
    type(JSON.stringify({ events: [], instructions: [{}] }));
    expect(screen.getByText("0 events, 1 instruction")).toBeTruthy();
  });

  it("unwraps an {idl} envelope for solana", async () => {
    submit.mockResolvedValue({ events: [] } as never);
    renderDialog({ chain: "solana" });
    type(JSON.stringify({ idl: { instructions: [{ name: "a" }] } }));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(submit).toHaveBeenCalled());
    expect(submit.mock.calls[0][0].artifact).toEqual({
      instructions: [{ name: "a" }],
    });
  });

  it("rejects an IDL that is an array, a primitive or empty", () => {
    renderDialog({ chain: "solana" });
    type("[1]");
    expect(screen.getByText("An Anchor IDL is a JSON object.")).toBeTruthy();
    type("{}");
    expect(
      screen.getByText(
        "That IDL declares no events or instructions. Check you pasted a program IDL."
      )
    ).toBeTruthy();
    expect(saveBtn().disabled).toBe(true);
  });

  it("submits the validated artifact with chain, address, family and org id", async () => {
    submit.mockResolvedValue({
      events: [{ name: "A" }, { name: "B" }],
    } as never);
    const onSubmitted = vi.fn();
    const { invalidate, onOpenChange } = renderDialog({
      organizationId: "org-1",
      onSubmitted,
    });
    type(JSON.stringify(ABI));
    fireEvent.click(saveBtn());

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(submit).toHaveBeenCalledWith(
      { chain: "base", address: "0xabc", artifact: ABI, family: "evm" },
      "org-1"
    );
    expect(toast.success).toHaveBeenCalledWith(
      "Interface saved: 2 events named. It now applies to everyone watching this contract."
    );
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["contract-interface", "base", "0xabc"],
    });
    expect(onSubmitted).toHaveBeenCalledTimes(1);
    expect(box().value).toBe("");
  });

  it("names a single event in singular", async () => {
    submit.mockResolvedValue({ events: [{ name: "A" }] } as never);
    renderDialog();
    type(JSON.stringify(ABI));
    fireEvent.click(saveBtn());
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Interface saved: 1 event named. It now applies to everyone watching this contract."
      )
    );
  });

  it("submits without an org id when none is given", async () => {
    submit.mockResolvedValue({ events: [] } as never);
    renderDialog();
    type(JSON.stringify(ABI));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(submit).toHaveBeenCalled());
    expect(submit.mock.calls[0][1]).toBeUndefined();
  });

  it("shows Saving and locks save and cancel while pending", async () => {
    submit.mockReturnValue(new Promise(() => undefined));
    renderDialog();
    type(JSON.stringify(ABI));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(saveBtn().textContent).toBe("Saving…"));
    expect(saveBtn().disabled).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("keeps the text, skips invalidation and does not close on rejection", async () => {
    submit.mockRejectedValue(new Error("Address is not a contract"));
    const onSubmitted = vi.fn();
    const { invalidate, onOpenChange } = renderDialog({ onSubmitted });
    type(JSON.stringify(ABI));
    fireEvent.click(saveBtn());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Address is not a contract")
    );
    expect(invalidate).not.toHaveBeenCalled();
    expect(onSubmitted).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(box().value).toBe(JSON.stringify(ABI));
    expect(saveBtn().disabled).toBe(false);
  });

  it("uses a generic message for a non-Error rejection", async () => {
    submit.mockRejectedValue("boom");
    renderDialog();
    type(JSON.stringify(ABI));
    fireEvent.click(saveBtn());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Could not save that interface")
    );
  });

  it("cancel asks the parent to close without submitting", () => {
    const { onOpenChange } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(submit).not.toHaveBeenCalled();
  });
});

describe("InterfaceSubmittedBadge", () => {
  it("titles the count in plural", () => {
    render(<InterfaceSubmittedBadge eventCount={3} />);
    expect(screen.getByText("ABI").getAttribute("title")).toBe(
      "Interface submitted: 3 events named"
    );
  });

  it("titles the count in singular and keeps a real zero", () => {
    const { rerender } = render(<InterfaceSubmittedBadge eventCount={1} />);
    expect(screen.getByText("ABI").getAttribute("title")).toBe(
      "Interface submitted: 1 event named"
    );
    rerender(<InterfaceSubmittedBadge eventCount={0} />);
    expect(screen.getByText("ABI").getAttribute("title")).toBe(
      "Interface submitted: 0 events named"
    );
  });
});
