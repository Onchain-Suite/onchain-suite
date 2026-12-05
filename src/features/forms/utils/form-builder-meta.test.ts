import { describe, expect, it } from "vitest";

import { readFormMeta } from "../forms.service";
import { applyStyle, applySurface } from "./form-builder-meta";

const base = readFormMeta(undefined);

describe("applySurface", () => {
  it("forces the hosted style on the hosted surface", () => {
    const next = applySurface({ ...base, style: "popup" }, "hosted");
    expect(next.surface).toBe("hosted");
    expect(next.style).toBe("hosted");
  });
  it("falls back to inline when leaving hosted", () => {
    const next = applySurface({ ...base, style: "hosted" }, "widget");
    expect(next.style).toBe("inline");
  });
  it("keeps a widget style when staying on widget", () => {
    expect(applySurface({ ...base, style: "popup" }, "widget").style).toBe(
      "popup"
    );
  });
});

describe("applyStyle", () => {
  it("derives the surface from the style", () => {
    expect(applyStyle(base, "hosted").surface).toBe("hosted");
    expect(applyStyle(base, "inline").surface).toBe("widget");
  });
});
