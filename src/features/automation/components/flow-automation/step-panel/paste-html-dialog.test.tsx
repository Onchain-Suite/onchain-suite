import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PasteHtmlDialog } from "./paste-html-dialog";

const renderDialog = (
  over: Partial<Parameters<typeof PasteHtmlDialog>[0]> = {}
) => {
  const props = {
    open: true,
    initial: "",
    onClose: vi.fn(),
    onSave: vi.fn(),
    ...over,
  };
  const utils = render(<PasteHtmlDialog {...props} />);
  return { ...utils, props };
};

const box = () => screen.getByLabelText("Email HTML") as HTMLTextAreaElement;

describe("PasteHtmlDialog", () => {
  it("renders nothing while closed", () => {
    renderDialog({ open: false });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows an empty editor with a disabled save and no size note", () => {
    renderDialog();
    expect(screen.getByText("Paste the email's HTML")).toBeTruthy();
    expect(box().value).toBe("");
    expect(
      (
        screen.getByRole("button", {
          name: "Use this HTML",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(screen.queryByText(/inbox-safe/)).toBeNull();
  });

  it("starts from the initial html and enables save", () => {
    renderDialog({ initial: "<p>hi</p>" });
    expect(box().value).toBe("<p>hi</p>");
    expect(
      (
        screen.getByRole("button", {
          name: "Use this HTML",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
  });

  it("keeps save disabled for whitespace only", () => {
    renderDialog();
    fireEvent.change(box(), { target: { value: "   \n " } });
    expect(
      (
        screen.getByRole("button", {
          name: "Use this HTML",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(screen.queryByText(/KB/)).toBeNull();
  });

  it("reports a safe size note, at least 1 KB", () => {
    renderDialog();
    fireEvent.change(box(), { target: { value: "<p>hi</p>" } });
    expect(screen.getByText("1 KB · looks inbox-safe")).toBeTruthy();
  });

  it("rounds the size to whole kilobytes", () => {
    renderDialog();
    fireEvent.change(box(), { target: { value: "a".repeat(3072) } });
    expect(screen.getByText("3 KB · looks inbox-safe")).toBeTruthy();
  });

  it.each([
    ["a script tag", "<script>x()</script>"],
    ["an iframe", "<IFRAME src='x'></IFRAME>"],
    ["a form", "<form action='x'></form>"],
    ["an object", "<object data='x'></object>"],
    ["an embed", "<embed src='x'>"],
    ["an inline handler", "<a onclick='x()'>y</a>"],
  ])("warns about %s", (_name, html) => {
    renderDialog();
    fireEvent.change(box(), { target: { value: html } });
    expect(
      screen.getByText(/has scripts, frames or forms, which inboxes strip/)
    ).toBeTruthy();
    expect(screen.queryByText(/looks inbox-safe/)).toBeNull();
  });

  it("saves the untrimmed text exactly as typed", () => {
    const { props } = renderDialog();
    fireEvent.change(box(), { target: { value: "  <p>x</p>  " } });
    fireEvent.click(screen.getByRole("button", { name: "Use this HTML" }));
    expect(props.onSave).toHaveBeenCalledWith("  <p>x</p>  ");
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("closes from Cancel without saving", () => {
    const { props } = renderDialog({ initial: "<p>x</p>" });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("closes on Escape", () => {
    const { props } = renderDialog();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("resets the draft to initial each time it reopens", () => {
    const onClose = vi.fn();
    const onSave = vi.fn();
    const { rerender } = render(
      <PasteHtmlDialog
        open
        initial="<p>a</p>"
        onClose={onClose}
        onSave={onSave}
      />
    );
    fireEvent.change(box(), { target: { value: "<p>edited</p>" } });
    rerender(
      <PasteHtmlDialog
        open={false}
        initial="<p>a</p>"
        onClose={onClose}
        onSave={onSave}
      />
    );
    rerender(
      <PasteHtmlDialog
        open
        initial="<p>a</p>"
        onClose={onClose}
        onSave={onSave}
      />
    );
    expect(box().value).toBe("<p>a</p>");
  });

  it("follows a changed initial while open", () => {
    const onClose = vi.fn();
    const onSave = vi.fn();
    const { rerender } = render(
      <PasteHtmlDialog
        open
        initial="<p>a</p>"
        onClose={onClose}
        onSave={onSave}
      />
    );
    rerender(
      <PasteHtmlDialog
        open
        initial="<p>b</p>"
        onClose={onClose}
        onSave={onSave}
      />
    );
    expect(box().value).toBe("<p>b</p>");
  });
});

describe("PasteHtmlDialog.Preview", () => {
  it("renders a sandboxed frame with the html as srcdoc", () => {
    render(
      <PasteHtmlDialog.Preview open html="<p>hello</p>" onClose={vi.fn()} />
    );
    expect(screen.getByText("Pasted email")).toBeTruthy();
    const frame = screen.getByTitle("Pasted email preview");
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.getAttribute("srcdoc")).toBe("<p>hello</p>");
  });

  it("renders nothing while closed and closes on Escape", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <PasteHtmlDialog.Preview open={false} html="x" onClose={onClose} />
    );
    expect(screen.queryByTitle("Pasted email preview")).toBeNull();
    rerender(<PasteHtmlDialog.Preview open html="x" onClose={onClose} />);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
