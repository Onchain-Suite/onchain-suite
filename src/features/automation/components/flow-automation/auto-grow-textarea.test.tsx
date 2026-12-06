import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AutoGrowTextarea } from "./auto-grow-textarea";

let scrollHeight = 0;

function mockScrollHeight(value: number) {
  scrollHeight = value;
  vi.spyOn(
    HTMLTextAreaElement.prototype,
    "scrollHeight",
    "get"
  ).mockImplementation(() => scrollHeight);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AutoGrowTextarea", () => {
  it("renders the value and passes native props through", () => {
    mockScrollHeight(0);
    render(
      <AutoGrowTextarea
        value="hello"
        onChange={() => {}}
        placeholder="Body"
        aria-label="Message"
      />
    );
    const el = screen.getByRole("textbox", { name: "Message" });
    expect((el as HTMLTextAreaElement).value).toBe("hello");
    expect(el.getAttribute("placeholder")).toBe("Body");
  });

  it("renders an empty value without crashing", () => {
    mockScrollHeight(0);
    render(<AutoGrowTextarea value="" onChange={() => {}} aria-label="m" />);
    expect((screen.getByLabelText("m") as HTMLTextAreaElement).value).toBe("");
  });

  it("never shrinks below the default minimum of 76px", () => {
    mockScrollHeight(10);
    render(<AutoGrowTextarea value="a" onChange={() => {}} aria-label="m" />);
    const el = screen.getByLabelText("m");
    expect(el.style.height).toBe("76px");
    expect(el.style.minHeight).toBe("76px");
    expect(el.style.overflowY).toBe("hidden");
  });

  it("grows to fit its content on mount", () => {
    mockScrollHeight(200);
    render(<AutoGrowTextarea value="a" onChange={() => {}} aria-label="m" />);
    const el = screen.getByLabelText("m");
    expect(el.style.height).toBe("200px");
    expect(el.style.overflowY).toBe("hidden");
  });

  it("caps at 320px by default and then scrolls", () => {
    mockScrollHeight(900);
    render(<AutoGrowTextarea value="a" onChange={() => {}} aria-label="m" />);
    const el = screen.getByLabelText("m");
    expect(el.style.height).toBe("320px");
    expect(el.style.overflowY).toBe("auto");
  });

  it("honours custom minHeight and maxHeight", () => {
    mockScrollHeight(150);
    render(
      <AutoGrowTextarea
        value="a"
        minHeight={40}
        maxHeight={100}
        onChange={() => {}}
        aria-label="m"
      />
    );
    const el = screen.getByLabelText("m");
    expect(el.style.minHeight).toBe("40px");
    expect(el.style.height).toBe("100px");
    expect(el.style.overflowY).toBe("auto");
  });

  it("is uncapped when maxHeight is 0", () => {
    mockScrollHeight(1000);
    render(
      <AutoGrowTextarea
        value="a"
        maxHeight={0}
        onChange={() => {}}
        aria-label="m"
      />
    );
    const el = screen.getByLabelText("m");
    expect(el.style.height).toBe("1000px");
    expect(el.style.overflowY).toBe("hidden");
  });

  it("recomputes when the value changes", () => {
    mockScrollHeight(100);
    const { rerender } = render(
      <AutoGrowTextarea value="a" onChange={() => {}} aria-label="m" />
    );
    const el = screen.getByLabelText("m");
    expect(el.style.height).toBe("100px");
    scrollHeight = 250;
    rerender(
      <AutoGrowTextarea value="a\nb" onChange={() => {}} aria-label="m" />
    );
    expect(el.style.height).toBe("250px");
  });

  it("recomputes on input while typing", () => {
    mockScrollHeight(100);
    render(<AutoGrowTextarea value="a" onChange={() => {}} aria-label="m" />);
    const el = screen.getByLabelText("m");
    scrollHeight = 180;
    fireEvent.input(el);
    expect(el.style.height).toBe("180px");
  });

  it("forwards change events to the caller", () => {
    mockScrollHeight(0);
    const onChange = vi.fn();
    render(<AutoGrowTextarea value="a" onChange={onChange} aria-label="m" />);
    fireEvent.change(screen.getByLabelText("m"), { target: { value: "ab" } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("appends a custom class name", () => {
    mockScrollHeight(0);
    render(
      <AutoGrowTextarea
        value=""
        className="extra"
        onChange={() => {}}
        aria-label="m"
      />
    );
    expect(screen.getByLabelText("m").className).toContain("extra");
  });
});
