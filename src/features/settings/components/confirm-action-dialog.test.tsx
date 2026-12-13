import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  ConfirmActionDialog,
  type ConfirmActionDialogProps,
} from "./confirm-action-dialog";

function renderDialog(over: Partial<ConfirmActionDialogProps> = {}) {
  const props: ConfirmActionDialogProps = {
    open: true,
    title: "Remove Ann?",
    description: "This can't be undone.",
    confirmLabel: "Remove",
    pending: false,
    onConfirm: vi.fn(),
    onOpenChange: vi.fn(),
    ...over,
  };
  render(<ConfirmActionDialog {...props} />);
  return props;
}

describe("ConfirmActionDialog", () => {
  it("shows the title and description and renders nothing when closed", () => {
    renderDialog();
    expect(screen.getByText("Remove Ann?")).toBeInTheDocument();
    expect(screen.getByText("This can't be undone.")).toBeInTheDocument();
  });

  it("is absent while closed", () => {
    renderDialog({ open: false });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("confirms only on the confirm button, and Cancel only closes", () => {
    const props = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(props.onConfirm).not.toHaveBeenCalled();
    expect(props.onOpenChange).toHaveBeenCalledWith(false);

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(props.onConfirm).toHaveBeenCalledTimes(1);
  });

  it("locks both buttons and ignores Escape while pending", () => {
    const props = renderDialog({ pending: true });

    expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(props.onOpenChange).not.toHaveBeenCalled();
  });
});
