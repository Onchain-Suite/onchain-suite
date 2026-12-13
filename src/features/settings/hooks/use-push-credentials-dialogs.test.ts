import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { usePushCredentialsDialogs } from "./use-push-credentials-dialogs";

describe("usePushCredentialsDialogs", () => {
  it("starts with everything closed", () => {
    const { result } = renderHook(() => usePushCredentialsDialogs());
    expect(result.current).toMatchObject({
      apnsOpen: false,
      fcmOpen: false,
      removing: null,
    });
  });

  it("opens and closes each setup dialog on its own", () => {
    const { result } = renderHook(() => usePushCredentialsDialogs());
    act(() => result.current.openApns());
    expect(result.current.apnsOpen).toBe(true);
    expect(result.current.fcmOpen).toBe(false);
    act(() => result.current.setApnsOpen(false));
    act(() => result.current.openFcm());
    expect(result.current).toMatchObject({ apnsOpen: false, fcmOpen: true });
  });

  it("tracks which provider is being removed and clears on close", () => {
    const { result } = renderHook(() => usePushCredentialsDialogs());
    act(() => result.current.removeFcm());
    expect(result.current.removing).toBe("fcm");
    act(() => result.current.removeApns());
    expect(result.current.removing).toBe("apns");
    act(() => result.current.onRemoveOpenChange(true));
    expect(result.current.removing).toBe("apns");
    act(() => result.current.onRemoveOpenChange(false));
    expect(result.current.removing).toBeNull();
  });

  it("keeps handler identities stable across renders", () => {
    const { result, rerender } = renderHook(() => usePushCredentialsDialogs());
    const first = result.current;
    act(() => result.current.openApns());
    rerender();
    expect(result.current.openApns).toBe(first.openApns);
    expect(result.current.removeFcm).toBe(first.removeFcm);
    expect(result.current.onRemoveOpenChange).toBe(first.onRemoveOpenChange);
  });
});
