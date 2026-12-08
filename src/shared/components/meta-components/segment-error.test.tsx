import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SegmentError from "./segment-error";

describe("SegmentError", () => {
  it("shows the title and calls reset from Try again", () => {
    const reset = vi.fn();
    render(<SegmentError title="Couldn't load your Loops" reset={reset} />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't load your Loops"
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("shows the error digest only when there is one", () => {
    const { rerender } = render(
      <SegmentError title="x" reset={vi.fn()} error={new Error("boom")} />
    );
    expect(screen.queryByText(/Error ID/)).toBeNull();
    rerender(
      <SegmentError
        title="x"
        reset={vi.fn()}
        error={Object.assign(new Error("boom"), { digest: "abc123" })}
      />
    );
    expect(screen.getByText("Error ID: abc123")).toBeInTheDocument();
  });
});
