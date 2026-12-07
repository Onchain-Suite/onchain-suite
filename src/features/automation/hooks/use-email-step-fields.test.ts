import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useEmailStepFields } from "./use-email-step-fields";
import type { EmailStepValues } from "@/automation/types/email-step";

const values = (over: Partial<EmailStepValues> = {}): EmailStepValues => ({
  source: "",
  templateId: "",
  templateName: "",
  subject: "",
  previewText: "",
  body: "",
  sender: "",
  ...over,
});

const setup = (v: Partial<EmailStepValues> = {}) => {
  const onChange = vi.fn();
  const onOpenBuilder = vi.fn();
  const view = renderHook(() =>
    useEmailStepFields({ values: values(v), onChange, onOpenBuilder })
  );
  return { ...view, onChange, onOpenBuilder };
};

describe("useEmailStepFields", () => {
  it("opens the builder when writing is chosen", () => {
    const { result, onChange, onOpenBuilder } = setup();
    act(() => result.current.choose("write"));
    expect(onChange).toHaveBeenCalledWith({ emailSource: "write" });
    expect(onOpenBuilder).toHaveBeenCalled();
    expect(result.current.pasting).toBe(false);
  });

  it("opens the paste dialog for html only when there is no body yet", () => {
    const empty = setup({ body: "  " });
    act(() => empty.result.current.choose("html"));
    expect(empty.result.current.pasting).toBe(true);
    const filled = setup({ body: "<p/>" });
    act(() => filled.result.current.choose("html"));
    expect(filled.result.current.pasting).toBe(false);
  });

  it("clears the source", () => {
    const { result, onChange } = setup({ source: "saved" });
    expect(result.current.source).toBe("saved");
    act(() => result.current.clearSource());
    expect(onChange).toHaveBeenCalledWith({ emailSource: "" });
  });

  it("saves pasted html, dropping the template, and closes the dialog", () => {
    const { result, onChange } = setup({ templateId: "t" });
    act(() => result.current.openPaste());
    expect(result.current.pasting).toBe(true);
    act(() => result.current.savePasted("<b/>"));
    expect(onChange).toHaveBeenCalledWith({
      emailSource: "html",
      body: "<b/>",
      templateId: "",
      templateName: "",
    });
    expect(result.current.pasting).toBe(false);
  });

  it("opens and closes the preview independently of the paste dialog", () => {
    const { result } = setup();
    act(() => result.current.openPreview());
    expect(result.current.previewing).toBe(true);
    expect(result.current.pasting).toBe(false);
    act(() => result.current.closePreview());
    expect(result.current.previewing).toBe(false);
  });
});
