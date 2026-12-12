import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import { DescribeLoopDialog } from "./describe-loop-dialog";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("../automation.service", () => ({
  automationService: { describeAutomation: vi.fn(), createAutomation: vi.fn() },
}));

const describeAutomation = vi.mocked(automationService.describeAutomation);
const createAutomation = vi.mocked(automationService.createAutomation);

const STEPS = [
  {
    kind: "trigger",
    label: "Joins your list",
    triggerType: "behavior",
    triggerPreset: "list_joined",
    requires: ["segment"],
    event: "List joined",
    preview: "Fires when a contact joins",
  },
] as never;

const renderDialog = (onOpenChange = vi.fn(), open = true) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DescribeLoopDialog open={open} onOpenChange={onOpenChange} />
    </QueryClientProvider>
  );
  return onOpenChange;
};

const box = () => screen.getByRole("textbox") as HTMLTextAreaElement;
const draftBtn = () =>
  screen.getByRole("button", {
    name: /Draft my Loop|Drafting/,
  }) as HTMLButtonElement;

describe("DescribeLoopDialog", () => {
  beforeEach(() => {
    router.push.mockReset();
    describeAutomation.mockReset();
    createAutomation.mockReset();
    vi.mocked(toast.error).mockReset();
  });

  it("renders nothing while closed", () => {
    renderDialog(vi.fn(), false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("starts empty with the draft button disabled and three examples", () => {
    renderDialog();
    expect(box().value).toBe("");
    expect(box().maxLength).toBe(1000);
    expect(draftBtn().disabled).toBe(true);
    expect(screen.getByText("Try one of these")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^When / })).toHaveLength(3);
  });

  it("keeps draft disabled for whitespace only", () => {
    renderDialog();
    fireEvent.change(box(), { target: { value: "   " } });
    expect(draftBtn().disabled).toBe(true);
  });

  it("fills the box from an example", () => {
    renderDialog();
    const [, example] = screen.getAllByRole("button", { name: /^When / });
    fireEvent.click(example);
    expect(box().value).toBe(example.textContent);
    expect(draftBtn().disabled).toBe(false);
  });

  it("cancel asks the parent to close", () => {
    const onOpenChange = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("describes the trimmed prompt, creates the draft and opens the builder", async () => {
    describeAutomation.mockResolvedValue({
      name: "Welcome flow",
      description: "Greets joiners",
      steps: STEPS,
    });
    createAutomation.mockResolvedValue({ automationId: "loop-9" } as never);
    renderDialog();

    fireEvent.change(box(), { target: { value: "  welcome people  " } });
    fireEvent.click(draftBtn());

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/automations/loop-9")
    );
    expect(describeAutomation).toHaveBeenCalledTimes(1);
    expect(describeAutomation.mock.calls[0][0]).toBe("welcome people");
    const body = createAutomation.mock.calls[0][0] as Record<string, unknown>;
    expect(body.name).toBe("Welcome flow");
    expect(body.description).toBe("Greets joiners");
    expect(body.trigger).toEqual({ type: "list_joined", event: "List joined" });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("falls back to Untitled Loop and an empty description", async () => {
    describeAutomation.mockResolvedValue({
      name: "",
      description: "",
      steps: STEPS,
    });
    createAutomation.mockResolvedValue({ automationId: "x1" } as never);
    renderDialog();
    fireEvent.change(box(), { target: { value: "go" } });
    fireEvent.click(draftBtn());
    await waitFor(() => expect(createAutomation).toHaveBeenCalled());
    const body = createAutomation.mock.calls[0][0] as Record<string, unknown>;
    expect(body.name).toBe("Untitled Loop");
    expect(body.description).toBe("");
  });

  it("locks the controls and shows Drafting while the request runs", async () => {
    describeAutomation.mockReturnValue(new Promise(() => undefined));
    renderDialog();
    fireEvent.change(box(), { target: { value: "go" } });
    fireEvent.click(draftBtn());
    await waitFor(() => expect(draftBtn().textContent).toBe("Drafting…"));
    expect(draftBtn().disabled).toBe(true);
    expect(box().disabled).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (
        screen.getAllByRole("button", {
          name: /^When /,
        })[0] as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it("does not close on Escape while busy", async () => {
    describeAutomation.mockReturnValue(new Promise(() => undefined));
    const onOpenChange = renderDialog();
    fireEvent.change(box(), { target: { value: "go" } });
    fireEvent.click(draftBtn());
    await waitFor(() => expect(draftBtn().textContent).toBe("Drafting…"));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("closes on Escape when idle", () => {
    const onOpenChange = renderDialog();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows the error message when describing fails and does not create", async () => {
    describeAutomation.mockRejectedValue(new Error("AI is down"));
    renderDialog();
    fireEvent.change(box(), { target: { value: "go" } });
    fireEvent.click(draftBtn());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("AI is down"));
    expect(createAutomation).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(draftBtn().textContent).toBe("Draft my Loop");
    expect(box().value).toBe("go");
  });

  it("shows a generic message for a non-Error rejection", async () => {
    describeAutomation.mockRejectedValue("nope");
    renderDialog();
    fireEvent.change(box(), { target: { value: "go" } });
    fireEvent.click(draftBtn());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't turn that into a Loop. Try rephrasing."
      )
    );
  });

  it("shows the create error when creating fails", async () => {
    describeAutomation.mockResolvedValue({
      name: "A",
      description: "",
      steps: STEPS,
    });
    createAutomation.mockRejectedValue(new Error("quota reached"));
    renderDialog();
    fireEvent.change(box(), { target: { value: "go" } });
    fireEvent.click(draftBtn());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("quota reached")
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it.each([
    ["no id", {}],
    ["an empty id", { automationId: "" }],
    ["a non-string id", { automationId: 5 }],
    ["a non-object response", "ok"],
  ])("explains when the response has %s", async (_n, res) => {
    describeAutomation.mockResolvedValue({
      name: "A",
      description: "",
      steps: STEPS,
    });
    createAutomation.mockResolvedValue(res as never);
    renderDialog();
    fireEvent.change(box(), { target: { value: "go" } });
    fireEvent.click(draftBtn());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Loop created but could not open the builder."
      )
    );
    expect(router.push).not.toHaveBeenCalled();
  });
});
