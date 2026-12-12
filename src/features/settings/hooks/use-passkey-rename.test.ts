import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PasskeyRecord } from "@/lib/passkey";

import { usePasskeyRename } from "./use-passkey-rename";

const { toast } = vi.hoisted(() => ({ toast: { error: vi.fn() } }));
vi.mock("sonner", () => ({ toast }));

const passkey = (name: string | null): PasskeyRecord => ({
  id: "pk_1",
  name,
  deviceType: null,
  backedUp: false,
  createdAt: null,
});

const setup = (name: string | null = "Mac") => {
  const onRename = vi.fn();
  const hook = renderHook(() =>
    usePasskeyRename({ passkey: passkey(name), onRename })
  );
  return { onRename, ...hook };
};

describe("usePasskeyRename", () => {
  beforeEach(() => vi.clearAllMocks());

  it("starts closed with the current name as the draft", () => {
    const { result } = setup("Mac");
    expect(result.current.isEditing).toBe(false);
    expect(result.current.draftName).toBe("Mac");
  });

  it("starts from an empty draft for an unnamed passkey", () => {
    expect(setup(null).result.current.draftName).toBe("");
  });

  it("keeps editing and toasts when the draft is blank", () => {
    const { result, onRename } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.setDraftName("   "));
    act(() => result.current.submit());
    expect(toast.error).toHaveBeenCalledWith("Passkey name cannot be empty");
    expect(result.current.isEditing).toBe(true);
    expect(onRename).not.toHaveBeenCalled();
  });

  it("closes without renaming when the name is unchanged", () => {
    const { result, onRename } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.submit());
    expect(result.current.isEditing).toBe(false);
    expect(onRename).not.toHaveBeenCalled();
  });

  it("renames with the trimmed name", () => {
    const { result, onRename } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.setDraftName("  Work  "));
    act(() => result.current.submit());
    expect(onRename).toHaveBeenCalledWith("pk_1", "Work");
    expect(result.current.isEditing).toBe(false);
  });

  it("cancel restores the draft and closes", () => {
    const { result } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.setDraftName("Other"));
    act(() => result.current.cancel());
    expect(result.current.isEditing).toBe(false);
    expect(result.current.draftName).toBe("Mac");
  });
});
