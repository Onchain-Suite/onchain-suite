/** Upload-dialog state, as one reducer so every transition is explicit. */
export interface LogoUploadState {
  file: File | null;
  saving: boolean;
  progress: number;
  success: boolean;
}

export type LogoUploadAction =
  | { type: "select"; file: File }
  | { type: "start" }
  | { type: "progress"; value: number }
  | { type: "succeeded" }
  | { type: "settled" }
  | { type: "failed" };

export const INITIAL_LOGO_UPLOAD_STATE: LogoUploadState = {
  file: null,
  saving: false,
  progress: 0,
  success: false,
};

export function logoUploadReducer(
  state: LogoUploadState,
  action: LogoUploadAction
): LogoUploadState {
  switch (action.type) {
    case "select":
      return { ...state, file: action.file, progress: 0, success: false };
    case "start":
      return { ...state, saving: true, progress: 0, success: false };
    case "progress":
      return { ...state, progress: action.value };
    // Uploading is over, so Cancel unlocks; the success view (and a locked
    // Upload button) stays until the close timer fires.
    case "succeeded":
      return { ...state, saving: false, success: true };
    // The close timer fired: drop the file and unlock the dialog.
    case "settled":
      return { ...state, file: null, progress: 0, saving: false };
    case "failed":
      return { ...state, saving: false, success: false };
    default:
      return state;
  }
}
