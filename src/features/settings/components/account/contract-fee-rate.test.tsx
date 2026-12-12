import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  ContractFeeRate,
  FEE_RATE_HELP,
  FeeRateInput,
} from "./contract-fee-rate";

interface SetupOptions {
  feeBps?: number;
  saving?: boolean;
  onSave?: (next: number | undefined) => Promise<unknown>;
}

function setup({ feeBps, saving = false, onSave }: SetupOptions = {}) {
  const save = vi.fn(onSave ?? (() => Promise.resolve()));
  render(
    <ContractFeeRate
      feeBps={feeBps}
      rowId="row-1"
      saving={saving}
      onSave={save}
    />
  );
  return save;
}

const openEditor = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const feeInput = () =>
  screen.getByPlaceholderText("Fee rate (optional)") as HTMLInputElement;
const saveButton = () =>
  screen.getByRole("button", { name: /^Save$|^Saving…$/ });

describe("ContractFeeRate", () => {
  it.each([
    [undefined, "Set fee rate"],
    [30, "Fee rate 0.3%"],
    [1, "Fee rate 0.01%"],
    [250, "Fee rate 2.5%"],
    [10000, "Fee rate 100%"],
  ])("labels a stored %s bps as %s", (feeBps, label) => {
    setup({ feeBps });

    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("shows a real zero fee rate as 0%, not as unset", () => {
    setup({ feeBps: 0 });

    expect(
      screen.getByRole("button", { name: "Fee rate 0%" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Set fee rate")).toBeNull();
  });

  it("opens an editor prefilled with the stored percent and the help text", () => {
    setup({ feeBps: 30 });
    openEditor("Fee rate 0.3%");

    expect(feeInput()).toHaveValue("0.3");
    expect(feeInput()).toHaveAttribute("id", "fee-row-1");
    expect(screen.getByText(FEE_RATE_HELP)).toBeInTheDocument();
    expect(screen.getByText("%")).toBeInTheDocument();
    expect(saveButton()).toBeEnabled();
  });

  it("opens an empty editor when there is no fee rate yet", () => {
    setup();
    openEditor("Set fee rate");

    expect(feeInput()).toHaveValue("");
  });

  it("prefills a zero fee rate as 0", () => {
    setup({ feeBps: 0 });
    openEditor("Fee rate 0%");

    expect(feeInput()).toHaveValue("0");
  });

  it.each([
    ["0.3", 30],
    ["0.29", 29],
    [".5", 50],
    ["2", 200],
    ["12.34", 1234],
    ["100", 10000],
    ["100%", 10000],
    [" 5 % ", 500],
    ["0", 0],
    ["", undefined],
    ["   ", undefined],
  ])("saves %j as %s bps", async (typed, bps) => {
    const save = setup();
    openEditor("Set fee rate");

    fireEvent.change(feeInput(), { target: { value: typed } });
    fireEvent.click(saveButton());

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save).toHaveBeenCalledWith(bps);
  });

  it("goes back to the read-only chip once the save resolves", async () => {
    setup({ feeBps: 30 });
    openEditor("Fee rate 0.3%");

    fireEvent.change(feeInput(), { target: { value: "1" } });
    fireEvent.click(saveButton());

    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
    // The chip shows the prop, which the parent owns.
    expect(
      screen.getByRole("button", { name: "Fee rate 0.3%" })
    ).toBeInTheDocument();
  });

  it("saves when the form is submitted", async () => {
    const save = setup();
    openEditor("Set fee rate");

    fireEvent.change(feeInput(), { target: { value: "3" } });
    fireEvent.submit(feeInput());

    await waitFor(() => expect(save).toHaveBeenCalledWith(300));
  });

  it.each([
    ["not a number", "abc", "Enter a number between 0 and 100"],
    ["negative", "-1", "Enter a number between 0 and 100"],
    ["over 100", "100.01", "Enter a number between 0 and 100"],
    ["far over 100", "101", "Enter a number between 0 and 100"],
    ["comma decimal", "1,5", "Enter a number between 0 and 100"],
    ["three decimals", "0.001", "Use at most 2 decimal places (0.01%)"],
  ])("rejects %s without calling onSave", (_name, typed, message) => {
    const save = setup();
    openEditor("Set fee rate");

    fireEvent.change(feeInput(), { target: { value: typed } });
    fireEvent.click(saveButton());

    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.queryByText(FEE_RATE_HELP)).toBeNull();
    expect(feeInput()).toHaveAttribute("aria-invalid", "true");
  });

  it("clears the validation message as soon as the value is edited", () => {
    setup();
    openEditor("Set fee rate");

    fireEvent.change(feeInput(), { target: { value: "abc" } });
    fireEvent.click(saveButton());
    expect(feeInput()).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(feeInput(), { target: { value: "ab" } });
    expect(feeInput()).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText(FEE_RATE_HELP)).toBeInTheDocument();
  });

  it("stays open with the draft when the save is rejected so it can be retried", async () => {
    const save = setup({
      onSave: vi
        .fn<(n: number | undefined) => Promise<unknown>>()
        .mockRejectedValueOnce(new Error("nope"))
        .mockResolvedValueOnce(undefined),
    });
    openEditor("Set fee rate");

    fireEvent.change(feeInput(), { target: { value: "4" } });
    fireEvent.click(saveButton());

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(feeInput()).toHaveValue("4");
    expect(screen.queryByText("nope")).toBeNull();
    expect(feeInput()).not.toHaveAttribute("aria-invalid");

    fireEvent.click(saveButton());
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save).toHaveBeenLastCalledWith(400);
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  });

  it("shows Saving and disables the save button while the parent is saving", () => {
    setup({ saving: true });
    openEditor("Set fee rate");

    expect(saveButton()).toHaveTextContent("Saving…");
    expect(saveButton()).toBeDisabled();
  });

  it("keeps Cancel disabled while the parent is saving", () => {
    setup({ saving: true });
    openEditor("Set fee rate");

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("cancels without saving and reopens from the stored value", () => {
    const save = setup({ feeBps: 30 });
    openEditor("Fee rate 0.3%");

    fireEvent.change(feeInput(), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(save).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
    openEditor("Fee rate 0.3%");
    expect(feeInput()).toHaveValue("0.3");
  });

  it("forgets an earlier validation error when the editor is reopened", () => {
    setup();
    openEditor("Set fee rate");
    fireEvent.change(feeInput(), { target: { value: "abc" } });
    fireEvent.click(saveButton());
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openEditor("Set fee rate");

    expect(feeInput()).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText(FEE_RATE_HELP)).toBeInTheDocument();
  });
});

describe("FeeRateInput", () => {
  it("shows the help text and reports typed text as it is", () => {
    const onChange = vi.fn();
    render(<FeeRateInput id="fee-x" value="1" onChange={onChange} />);

    expect(screen.getByText(FEE_RATE_HELP)).toBeInTheDocument();
    expect(feeInput()).toHaveValue("1");
    expect(feeInput()).toHaveAttribute("aria-describedby", "fee-x-help");

    fireEvent.change(feeInput(), { target: { value: "1.5%" } });
    expect(onChange).toHaveBeenCalledWith("1.5%");
  });

  it("replaces the help text with the error and marks the field invalid", () => {
    render(
      <FeeRateInput id="fee-x" value="" onChange={vi.fn()} error="Bad value" />
    );

    expect(screen.getByText("Bad value")).toBeInTheDocument();
    expect(screen.queryByText(FEE_RATE_HELP)).toBeNull();
    expect(feeInput()).toHaveAttribute("aria-invalid", "true");
  });
});
