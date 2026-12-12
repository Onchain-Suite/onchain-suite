import { describe, expect, it } from "vitest";

import {
  EMAIL_IMAGE_MAX,
  emailImageLink,
  emailImageTag,
  emailImageWidth,
} from "./email-image";

describe("emailImageWidth", () => {
  it("keeps a small image at its own width", () => {
    expect(emailImageWidth(320)).toBe(320);
    expect(emailImageWidth("200")).toBe(200);
  });

  it("caps a wide image at the column", () => {
    expect(emailImageWidth(1200)).toBe(EMAIL_IMAGE_MAX);
  });

  it("fills the column when no width is stored", () => {
    for (const w of [null, undefined, 0, -10, "abc", Number.NaN]) {
      expect(emailImageWidth(w)).toBe(EMAIL_IMAGE_MAX);
    }
  });
});

describe("emailImageTag", () => {
  it("sets both the width attribute and the max-width", () => {
    const tag = emailImageTag("https://a.example/x.png", "Art", 300);
    expect(tag).toContain('width="300"');
    expect(tag).toContain("max-width:300px");
  });

  it("renders exactly as before for an image without a width", () => {
    expect(emailImageTag("s", "a", null)).toBe(
      '<img src="s" alt="a" width="552" style="display:block;width:100%;max-width:552px;border:0;border-radius:6px">'
    );
  });
});

describe("emailImageLink", () => {
  it("wraps the image only when there is a link", () => {
    expect(emailImageLink("https://a.example", "<img>")).toBe(
      '<a href="https://a.example" style="text-decoration:none"><img></a>'
    );
    expect(emailImageLink("", "<img>")).toBe("<img>");
  });
});
