import { describe, expect, it } from "vitest";

import { htmlSizeLabel, isRiskyHtml } from "./paste-html";

describe("isRiskyHtml", () => {
  it.each([
    "<script>x</script>",
    "<SCRIPT src=a>",
    "< iframe src=x>",
    "<form action=x>",
    '<a onclick="x">',
    "<object data=x>",
    "<embed src=x>",
  ])("flags %s", (html) => {
    expect(isRiskyHtml(html)).toBe(true);
  });

  it.each(["", "<p>hi</p>", "<a href='x'>online</a>", "<formal>x</formal>"])(
    "passes %j",
    (html) => {
      expect(isRiskyHtml(html)).toBe(false);
    }
  );
});

describe("htmlSizeLabel", () => {
  it("never goes under 1 KB", () => {
    expect(htmlSizeLabel("")).toBe("1 KB");
    expect(htmlSizeLabel("<p>")).toBe("1 KB");
  });

  it("rounds to whole KB and counts bytes, not characters", () => {
    expect(htmlSizeLabel("a".repeat(2048))).toBe("2 KB");
    expect(htmlSizeLabel("é".repeat(1024))).toBe("2 KB");
  });
});
