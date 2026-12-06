export const APPLE_KEYS_URL =
  "https://developer.apple.com/account/resources/authkeys/list";
export const FIREBASE_URL = "https://console.firebase.google.com/";

/** Apple key and team ids are exactly 10 alphanumeric characters. */
export const APNS_TEN_CHARS = /^[A-Za-z0-9]{10}$/;

export const FILE_INPUT_CLASS =
  "block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted/70";

export const APNS_ERROR_MESSAGES = {
  readFile: "Couldn't read that .p8 file.",
  save: "Couldn't save the key.",
  connected: "iOS push connected.",
  unverified: "Saved, but Apple hasn't verified the key.",
} as const;

export const FCM_ERROR_MESSAGES = {
  readFile: "Couldn't read that JSON file.",
  save: "Couldn't save the key.",
  invalidJson: "That isn't valid JSON. Upload the service-account file.",
  missingFields:
    "That JSON is missing project_id / client_email / private_key.",
  connected: "Android push connected.",
  unverified: "Saved, but Google hasn't verified the credential.",
} as const;
