import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useObjectUrl } from "./use-object-url";

const create = vi.fn();
const revoke = vi.fn();
const file = (name: string) => new File(["x"], name);

beforeEach(() => {
  create.mockReset().mockImplementation((f: File) => `blob:${f.name}`);
  revoke.mockReset();
  URL.createObjectURL = create;
  URL.revokeObjectURL = revoke;
});

afterEach(() => vi.restoreAllMocks());

describe("useObjectUrl", () => {
  it("is null without a file and never touches the URL API", () => {
    const { result } = renderHook(() => useObjectUrl(null));
    expect(result.current).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("creates a URL for the file and revokes it on unmount", () => {
    const { result, unmount } = renderHook(() => useObjectUrl(file("a.png")));
    expect(result.current).toBe("blob:a.png");
    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:a.png");
  });

  it("revokes the old URL when the file is replaced, and clears on null", () => {
    const first = file("a.png");
    const second = file("b.png");
    const { result, rerender } = renderHook(
      ({ f }: { f: File | null }) => useObjectUrl(f),
      { initialProps: { f: first as File | null } }
    );
    rerender({ f: second });
    expect(revoke).toHaveBeenCalledWith("blob:a.png");
    expect(result.current).toBe("blob:b.png");
    rerender({ f: null });
    expect(revoke).toHaveBeenCalledWith("blob:b.png");
    expect(result.current).toBeNull();
  });
});
