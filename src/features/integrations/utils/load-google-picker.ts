import type {
  GooglePickerNamespace,
  GooglePickerWindow,
} from "../types/google-picker";

/* Loads Google's Picker on demand: no global script tag, nothing fetched
 * until someone chooses a sheet. Browser only. */

export const GOOGLE_API_SRC = "https://apis.google.com/js/api.js";

/** Long enough for a slow connection, short enough that a blocked script
 *  (an ad blocker, a strict network) says so rather than spinning. */
export const PICKER_LOAD_TIMEOUT_MS = 15_000;

const win = () => window as unknown as GooglePickerWindow;

const loadedPicker = (): GooglePickerNamespace | null =>
  win().google?.picker ?? null;

let pending: Promise<GooglePickerNamespace> | null = null;

function loadScript(): Promise<void> {
  if (win().gapi) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let tag = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_API_SRC}"]`
    );
    if (!tag) {
      tag = document.createElement("script");
      tag.src = GOOGLE_API_SRC;
      tag.async = true;
      document.head.appendChild(tag);
    }
    tag.addEventListener("load", () => resolve(), { once: true });
    tag.addEventListener(
      "error",
      () => {
        tag?.remove();
        reject(new Error("Google's file picker couldn't load."));
      },
      { once: true }
    );
  });
}

function loadPickerLibrary(): Promise<GooglePickerNamespace> {
  return new Promise((resolve, reject) => {
    const { gapi } = win();
    if (!gapi) {
      reject(new Error("Google's file picker couldn't load."));
      return;
    }
    gapi.load("picker", {
      callback: () => {
        const ns = loadedPicker();
        if (ns) resolve(ns);
        else reject(new Error("Google's file picker couldn't load."));
      },
      onerror: () => reject(new Error("Google's file picker couldn't load.")),
    });
  });
}

/**
 * `google.picker`, loading api.js and the picker library the first time.
 * Rejects after `timeoutMs`; a failed load is not cached, so the next try
 * starts over.
 */
export function loadGooglePicker(
  timeoutMs: number = PICKER_LOAD_TIMEOUT_MS
): Promise<GooglePickerNamespace> {
  const ready = loadedPicker();
  if (ready) return Promise.resolve(ready);
  if (!pending) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () =>
          reject(
            new Error(
              "Google's file picker took too long to load. Check that nothing is blocking apis.google.com, then try again."
            )
          ),
        timeoutMs
      );
    });
    // Settled either way, the next call starts from what is on `window`:
    // the loaded library, or a fresh try after a failure.
    pending = Promise.race([
      loadScript().then(loadPickerLibrary),
      timeout,
    ]).finally(() => {
      clearTimeout(timer);
      pending = null;
    });
  }
  return pending;
}
