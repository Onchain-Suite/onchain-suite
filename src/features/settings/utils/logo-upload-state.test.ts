import { describe, expect, it } from "vitest";

import {
  INITIAL_LOGO_UPLOAD_STATE,
  type LogoUploadAction,
  logoUploadReducer,
  type LogoUploadState,
} from "./logo-upload-state";

const png = new File(["x"], "a.png", { type: "image/png" });
const run = (state: LogoUploadState, ...actions: LogoUploadAction[]) =>
  actions.reduce(logoUploadReducer, state);

describe("logoUploadReducer", () => {
  it("selecting a file clears progress and a stale success", () => {
    const stale = { ...INITIAL_LOGO_UPLOAD_STATE, success: true, progress: 80 };
    expect(run(stale, { type: "select", file: png })).toEqual({
      file: png,
      saving: false,
      progress: 0,
      success: false,
    });
  });

  it("walks a successful upload through to the settled dialog", () => {
    const state = run(
      INITIAL_LOGO_UPLOAD_STATE,
      { type: "select", file: png },
      { type: "start" },
      { type: "progress", value: 40 }
    );
    expect(state).toMatchObject({ saving: true, progress: 40, file: png });

    const done = run(state, { type: "succeeded" });
    // Changed on purpose (was: saving stayed true after success, which kept
    // Cancel disabled until the close timer): uploading is over once it succeeds.
    expect(done).toMatchObject({ saving: false, success: true });

    expect(run(done, { type: "settled" })).toEqual({
      file: null,
      saving: false,
      progress: 0,
      success: true,
    });
  });

  it("a failure unlocks the dialog and keeps the file for a retry", () => {
    const failed = run(
      INITIAL_LOGO_UPLOAD_STATE,
      { type: "select", file: png },
      { type: "start" },
      { type: "failed" }
    );
    expect(failed).toMatchObject({ saving: false, success: false, file: png });
  });

  it("ignores an unknown action", () => {
    expect(
      logoUploadReducer(INITIAL_LOGO_UPLOAD_STATE, {
        type: "nope",
      } as unknown as LogoUploadAction)
    ).toBe(INITIAL_LOGO_UPLOAD_STATE);
  });
});
