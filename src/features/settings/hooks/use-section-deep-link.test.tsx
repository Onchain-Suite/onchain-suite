import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSectionDeepLink } from "./use-section-deep-link";

const { router, nav } = vi.hoisted(() => ({
  router: { replace: vi.fn() },
  nav: { params: new URLSearchParams() as URLSearchParams | null },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => nav.params,
}));

const scrollIntoView = vi.fn();

beforeEach(() => {
  router.replace.mockReset();
  scrollIntoView.mockReset();
  Element.prototype.scrollIntoView = scrollIntoView;
  document.body.innerHTML = '<div id="contracts"></div>';
  nav.params = new URLSearchParams();
});

describe("useSectionDeepLink", () => {
  it("scrolls a known card into view", () => {
    nav.params = new URLSearchParams("section=contracts");
    renderHook(() => useSectionDeepLink());
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
  });

  it("does nothing when the target card is not on the page", () => {
    nav.params = new URLSearchParams("section=sender-addresses");
    renderHook(() => useSectionDeepLink());
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("redirects the moved sender-verification section", () => {
    nav.params = new URLSearchParams("section=sender-verification");
    renderHook(() => useSectionDeepLink());
    expect(router.replace).toHaveBeenCalledWith(
      "/integrations?tab=channels&channel=email"
    );
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it.each([null, "", "section=unknown"])("ignores %j", (query) => {
    nav.params = query === null ? null : new URLSearchParams(query);
    renderHook(() => useSectionDeepLink());
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
