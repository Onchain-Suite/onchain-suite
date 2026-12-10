import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Dialog, DialogContent, DialogTitle } from "./dialog";

describe("DialogContent", () => {
  // A grid column defaults to min-width: auto, so one long unbreakable line
  // (a webhook URL, a code snippet) widened the dialog past its frame and
  // clipped its left edge. The single column must be allowed to shrink.
  it("lets its column shrink below its content", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Title</DialogTitle>
        </DialogContent>
      </Dialog>
    );
    expect(screen.getByRole("dialog").className).toContain(
      "grid-cols-[minmax(0,1fr)]"
    );
  });

  it("still lets a caller choose its own columns", () => {
    render(
      <Dialog open>
        <DialogContent className="grid-cols-2">
          <DialogTitle>Title</DialogTitle>
        </DialogContent>
      </Dialog>
    );
    const cls = screen.getByRole("dialog").className;
    expect(cls).toContain("grid-cols-2");
    expect(cls).not.toContain("grid-cols-[minmax(0,1fr)]");
  });
});
