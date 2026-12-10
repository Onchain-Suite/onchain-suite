import { afterEach, describe, expect, it, vi } from "vitest";

import type { GooglePickerWindow } from "../types/google-picker";
import { GOOGLE_API_SRC, loadGooglePicker } from "./load-google-picker";

const win = () => window as unknown as GooglePickerWindow;

afterEach(() => {
  vi.useRealTimers();
  delete win().gapi;
  delete win().google;
  document.head.querySelectorAll("script").forEach((s) => s.remove());
});

describe("loadGooglePicker", () => {
  it("adds api.js once, on demand, and loads the picker library", async () => {
    const picker = { marker: true } as never;
    const pending = loadGooglePicker(1_000);
    const tag = document.head.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_API_SRC}"]`
    );
    expect(tag).toBeTruthy();
    win().gapi = {
      load: (_lib, cfg) => {
        win().google = { picker };
        cfg.callback();
      },
    };
    tag?.dispatchEvent(new Event("load"));
    await expect(pending).resolves.toBe(picker);
    // Loaded: no second tag.
    await expect(loadGooglePicker()).resolves.toBe(picker);
    expect(document.head.querySelectorAll("script")).toHaveLength(1);
  });

  it("gives up after the timeout and can try again", async () => {
    vi.useFakeTimers();
    const pending = loadGooglePicker(50);
    vi.advanceTimersByTime(60);
    await expect(pending).rejects.toThrow(/took too long/);
    // Forgotten: the next call starts a fresh load rather than the dead one.
    const again = loadGooglePicker(50);
    vi.advanceTimersByTime(60);
    await expect(again).rejects.toThrow(/took too long/);
  });

  it("says so when the script is blocked", async () => {
    const pending = loadGooglePicker(1_000);
    document.head
      .querySelector(`script[src="${GOOGLE_API_SRC}"]`)
      ?.dispatchEvent(new Event("error"));
    await expect(pending).rejects.toThrow(/couldn't load/);
  });
});
