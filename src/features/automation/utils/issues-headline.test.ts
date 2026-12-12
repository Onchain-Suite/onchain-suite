import { describe, expect, it } from "vitest";

import { isPublicIssueCode, issuesHeadline } from "./issues-headline";

describe("issuesHeadline", () => {
  it("is empty when there is nothing", () => {
    expect(issuesHeadline(0, 0)).toBe("");
  });
  it("uses singular and plural forms", () => {
    expect(issuesHeadline(1, 0)).toBe("1 issue blocks go-live");
    expect(issuesHeadline(2, 0)).toBe("2 issues block go-live");
    expect(issuesHeadline(0, 1)).toBe("1 warning");
    expect(issuesHeadline(0, 3)).toBe("3 warnings");
  });
  it("joins both parts", () => {
    expect(issuesHeadline(2, 1)).toBe("2 issues block go-live · 1 warning");
  });
});

describe("isPublicIssueCode", () => {
  it("hides missing, empty and local codes", () => {
    expect(isPublicIssueCode(undefined)).toBe(false);
    expect(isPublicIssueCode(null)).toBe(false);
    expect(isPublicIssueCode("")).toBe(false);
    expect(isPublicIssueCode("local.no_steps")).toBe(false);
  });
  it("shows backend codes", () => {
    expect(isPublicIssueCode("graph.invalid")).toBe(true);
  });
});
