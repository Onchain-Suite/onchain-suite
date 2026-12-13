import {
  SMART_SENDING_MAX_HOURS,
  SMART_SENDING_MIN_HOURS,
  type SmartSendingSettings,
} from "@/settings/smart-sending.service";

/** "10h". */
export const formatHours = (hours: number): string => `${hours}h`;

/** The header chip: "10h (default)" or "24h" when the org saved its own. */
export const describeSmartSendingWindow = (s: SmartSendingSettings): string =>
  `${formatHours(s.windowHours)}${s.isCustomWindow ? "" : " (default)"}`;

export interface SmartSendingWindowParse {
  /** `Number(text)`: NaN for junk, 0 for an empty box (which is invalid). */
  hours: number;
  /** A whole number inside the backend's bounds. */
  isValid: boolean;
}

/** What was typed in the window box, and whether the backend would take it. */
export function parseSmartSendingWindow(text: string): SmartSendingWindowParse {
  const hours = Number(text);
  const isValid =
    text.trim().length > 0 &&
    Number.isInteger(hours) &&
    hours >= SMART_SENDING_MIN_HOURS &&
    hours <= SMART_SENDING_MAX_HOURS;
  return { hours, isValid };
}

export interface SmartSendingDirtyParams {
  settings: SmartSendingSettings | undefined;
  hours: number;
  enabledByDefault: boolean;
}

/** True when the form differs from what is saved; never before it loads. */
export const isSmartSendingDirty = ({
  settings,
  hours,
  enabledByDefault,
}: SmartSendingDirtyParams): boolean =>
  settings !== undefined &&
  (hours !== settings.windowHours ||
    enabledByDefault !== settings.enabledByDefault);

/**
 * The window error shows whenever the box is not a usable number, a blank box
 * included (a blank box is not a typed 0, and Save is blocked for it).
 */
export const showSmartSendingWindowError = (isValid: boolean): boolean =>
  !isValid;
