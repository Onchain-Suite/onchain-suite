import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  emailSourceOf,
  EmailStepFields,
  type EmailStepFieldsProps,
  type EmailStepValues,
} from "./email-step-fields";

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

const setup = (
  v: Partial<EmailStepValues> = {},
  over: Partial<EmailStepFieldsProps> = {}
) => {
  const props: EmailStepFieldsProps = {
    values: values(v),
    templateOptions: [
      { value: "t1", label: "Welcome" },
      { value: "t2", label: "Digest" },
    ],
    senderOptions: [{ value: "a@x.io", label: "a@x.io" }],
    sendersLoading: false,
    noVerifiedSender: false,
    opening: false,
    onTemplate: vi.fn(),
    onChange: vi.fn(),
    onSender: vi.fn(),
    onOpenBuilder: vi.fn(),
    ...over,
  };
  return { props, ...render(<EmailStepFields {...props} />) };
};

describe("emailSourceOf", () => {
  it("prefers the stored source", () => {
    expect(emailSourceOf({ source: "write", templateId: "t", body: "b" })).toBe(
      "write"
    );
  });
  it("infers saved from a template id for an older step", () => {
    expect(emailSourceOf({ source: "", templateId: "t", body: "" })).toBe(
      "saved"
    );
  });
  it("infers html from a non-blank body", () => {
    expect(emailSourceOf({ source: "", templateId: "", body: " <p>" })).toBe(
      "html"
    );
  });
  it("is empty when nothing is set, including a blank body", () => {
    expect(emailSourceOf({ source: "", templateId: "", body: "   " })).toBe("");
  });
});

describe("EmailStepFields subject and preview", () => {
  it("shows the values and emits each change as a patch", () => {
    const { props } = setup({ subject: "Hi", previewText: "Pre" });
    const subject = screen.getByLabelText("Subject line") as HTMLInputElement;
    const preview = screen.getByLabelText(/Preview text/) as HTMLInputElement;
    expect(subject.value).toBe("Hi");
    expect(preview.value).toBe("Pre");
    fireEvent.change(subject, { target: { value: "Hello" } });
    expect(props.onChange).toHaveBeenLastCalledWith({ subject: "Hello" });
    fireEvent.change(preview, { target: { value: "P2" } });
    expect(props.onChange).toHaveBeenLastCalledWith({ previewText: "P2" });
    expect(screen.getByText("(optional)")).toBeTruthy();
  });
});

describe("EmailStepFields choosing a source", () => {
  it("offers the three ways to make the email", () => {
    setup();
    const group = screen.getByRole("group", { name: "How to make the email" });
    expect(within(group).getAllByRole("button")).toHaveLength(3);
  });

  it("writing it here records the source and opens the builder", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("button", { name: /Write it here/ }));
    expect(props.onChange).toHaveBeenCalledWith({ emailSource: "write" });
    expect(props.onOpenBuilder).toHaveBeenCalledTimes(1);
  });

  it("using a saved email only records the source", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("button", { name: /Use a saved email/ }));
    expect(props.onChange).toHaveBeenCalledWith({ emailSource: "saved" });
    expect(props.onOpenBuilder).not.toHaveBeenCalled();
  });

  it("pasting HTML records the source and opens the paste dialog", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("button", { name: /Paste HTML/ }));
    expect(props.onChange).toHaveBeenCalledWith({ emailSource: "html" });
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByLabelText("Email HTML")).toBeTruthy();
  });
});

describe("EmailStepFields saved email", () => {
  it("shows the chosen template and emits the picked template id", () => {
    const { props } = setup({ source: "saved", templateId: "t1" });
    fireEvent.click(screen.getByRole("button", { name: "Welcome" }));
    fireEvent.click(screen.getByRole("option", { name: "Digest" }));
    expect(props.onTemplate).toHaveBeenCalledWith("t2");
  });

  it("shows Choose when the template is unknown", () => {
    setup({ source: "saved", templateId: "gone" });
    expect(screen.getByRole("button", { name: "Choose…" })).toBeTruthy();
  });

  it("Change clears the source", () => {
    const { props } = setup({ source: "saved" });
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(props.onChange).toHaveBeenCalledWith({ emailSource: "" });
  });

  it("an older step with only a template id reads as saved", () => {
    setup({ templateId: "t2" });
    expect(screen.getByText("Saved email")).toBeTruthy();
  });
});

describe("EmailStepFields pasted HTML", () => {
  it("with no body shows the drop target that opens the dialog", () => {
    setup({ source: "html" });
    fireEvent.click(
      screen.getByRole("button", { name: /Paste the email's HTML/ })
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("with a body shows its size and a sandboxed thumbnail", () => {
    const { container } = setup({ source: "html", body: "<p>hi</p>" });
    expect(screen.getByText("Pasted HTML")).toBeTruthy();
    expect(screen.getByText("1 KB · sent as written")).toBeTruthy();
    const frame = container.querySelector("iframe") as HTMLIFrameElement;
    expect(frame.getAttribute("srcdoc")).toBe("<p>hi</p>");
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.style.transform).toBe("scale(0.45)");
  });

  it("rounds a larger body to whole kilobytes", () => {
    setup({ source: "html", body: "a".repeat(3000) });
    expect(screen.getByText("3 KB · sent as written")).toBeTruthy();
  });

  it("an older step with only a body reads as html", () => {
    setup({ body: "<b>x</b>" });
    expect(screen.getByText("Pasted HTML")).toBeTruthy();
  });

  it("Preview opens the full size preview", () => {
    setup({ source: "html", body: "<p>hi</p>" });
    fireEvent.click(screen.getByRole("button", { name: /Preview/ }));
    expect(screen.getByText("Pasted email")).toBeTruthy();
    expect(screen.getByTitle("Pasted email preview")).toBeTruthy();
  });

  it("Replace opens the dialog filled with the current body", () => {
    setup({ source: "html", body: "<p>hi</p>" });
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(
      (screen.getByLabelText("Email HTML") as HTMLTextAreaElement).value
    ).toBe("<p>hi</p>");
  });

  it("saving the dialog emits the html and drops any template", () => {
    const { props } = setup({ source: "html" });
    fireEvent.click(
      screen.getByRole("button", { name: /Paste the email's HTML/ })
    );
    const save = screen.getByRole("button", {
      name: "Use this HTML",
    }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Email HTML"), {
      target: { value: "<p>new</p>" },
    });
    fireEvent.click(save);
    expect(props.onChange).toHaveBeenCalledWith({
      emailSource: "html",
      body: "<p>new</p>",
      templateId: "",
      templateName: "",
    });
    expect(screen.queryByLabelText("Email HTML")).toBeNull();
  });

  it("cancelling the dialog emits nothing", () => {
    const { props } = setup({ source: "html" });
    fireEvent.click(
      screen.getByRole("button", { name: /Paste the email's HTML/ })
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(props.onChange).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("Email HTML")).toBeNull();
  });
});

describe("EmailStepFields written in the editor", () => {
  it("with no template offers to write it", () => {
    const { props } = setup({ source: "write" });
    fireEvent.click(screen.getByRole("button", { name: /Write the email/ }));
    expect(props.onOpenBuilder).toHaveBeenCalledTimes(1);
  });

  it("shows Opening while the editor is opening", () => {
    setup({ source: "write" }, { opening: true });
    const button = screen.getByRole("button", {
      name: /Opening the editor/,
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it("with a template shows its name and an edit button", () => {
    const { props } = setup({
      source: "write",
      templateId: "t1",
      templateName: "Launch mail",
    });
    expect(screen.getByText("Launch mail")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Edit the email/ }));
    expect(props.onOpenBuilder).toHaveBeenCalledTimes(1);
  });

  it("falls back to a generic name and disables edit while opening", () => {
    setup({ source: "write", templateId: "t1" }, { opening: true });
    expect(screen.getByText("Written in the editor")).toBeTruthy();
    const button = screen.getByRole("button", {
      name: /Opening…/,
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it("Change clears the source", () => {
    const { props } = setup({ source: "write" });
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(props.onChange).toHaveBeenCalledWith({ emailSource: "" });
  });
});

describe("EmailStepFields sender", () => {
  it("shows the organization default and emits the picked sender", () => {
    const { props } = setup();
    fireEvent.click(
      screen.getByRole("button", { name: "Organization default" })
    );
    fireEvent.click(screen.getByRole("option", { name: "a@x.io" }));
    expect(props.onSender).toHaveBeenCalledWith("a@x.io");
  });

  it("shows loading while senders load", () => {
    setup({}, { sendersLoading: true });
    expect(
      screen.getByRole("button", { name: "Loading senders…" })
    ).toBeTruthy();
  });

  it("warns when no sender is verified", () => {
    setup({}, { noVerifiedSender: true });
    expect(
      screen.getByText(/Verify a sending domain in Settings/)
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Organization default" })
    ).toBeNull();
  });

  it("still shows the picker when none is verified but senders are loading", () => {
    setup({}, { noVerifiedSender: true, sendersLoading: true });
    expect(screen.queryByText(/Verify a sending domain/)).toBeNull();
    expect(
      screen.getByRole("button", { name: "Loading senders…" })
    ).toBeTruthy();
  });
});
