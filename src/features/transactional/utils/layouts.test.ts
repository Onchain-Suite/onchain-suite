import { describe, expect, it } from "vitest";

import {
  layoutProblem,
  previewLayout,
  slotCount,
  STARTER_LAYOUT_HTML,
} from "./layouts";

describe("layouts", () => {
  it("needs a name and exactly one content slot", () => {
    expect(layoutProblem("", STARTER_LAYOUT_HTML)).toBe(
      "Name the layout first."
    );
    expect(layoutProblem("Brand", "<div></div>")).toMatch(/Add/);
    expect(layoutProblem("Brand", "{{{ content }}}{{{content}}}")).toMatch(
      /once/
    );
    expect(layoutProblem("Brand", STARTER_LAYOUT_HTML)).toBeNull();
    expect(slotCount("{{{content}}} and {{{   content }}}")).toBe(2);
  });

  it("previews the layout with sample content in the slot", () => {
    expect(previewLayout("<main>{{{ content }}}</main>")).toBe(
      "<main><p>Your template's content goes here.</p></main>"
    );
  });
});
