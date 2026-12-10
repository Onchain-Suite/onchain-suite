/**
 * The slice of Google's Picker API (`google.picker`, loaded from
 * apis.google.com/js/api.js) that choosing a sheet uses. Typed by hand from
 * developers.google.com/workspace/drive/picker/reference so nothing is `any`;
 * add members here when the UI starts using them.
 */

/** The callback's argument: keyed by `Response.*`, values per `Document.*`. */
export type GooglePickerResponse = Record<string, unknown>;

export interface GooglePicker {
  setVisible(visible: boolean): void;
  dispose(): void;
}

export interface GooglePickerBuilder {
  addView(view: string): GooglePickerBuilder;
  enableFeature(feature: string): GooglePickerBuilder;
  setOAuthToken(token: string): GooglePickerBuilder;
  setDeveloperKey(key: string): GooglePickerBuilder;
  setAppId(appId: string): GooglePickerBuilder;
  setTitle(title: string): GooglePickerBuilder;
  setCallback(cb: (data: GooglePickerResponse) => void): GooglePickerBuilder;
  build(): GooglePicker;
}

/** `google.picker`. */
export interface GooglePickerNamespace {
  PickerBuilder: new () => GooglePickerBuilder;
  ViewId: { SPREADSHEETS: string };
  Feature: { NAV_HIDDEN: string };
  Response: { ACTION: string; DOCUMENTS: string };
  Action: { PICKED: string; CANCEL: string };
  Document: { ID: string; NAME: string };
}

/** `gapi`, as far as loading a library goes. */
export interface GapiLoadConfig {
  callback: () => void;
  onerror?: () => void;
  timeout?: number;
  ontimeout?: () => void;
}

export interface Gapi {
  load(library: string, config: GapiLoadConfig): void;
}

/** What api.js and the picker library put on `window`. */
export interface GooglePickerWindow {
  gapi?: Gapi;
  google?: { picker?: GooglePickerNamespace };
}
