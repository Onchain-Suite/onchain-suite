import type {
  PushDelivery,
  PushFrequency,
  PushPlacement,
} from "@/campaigns/campaigns.service";
import type { SelectOption } from "@/campaigns/types/in-app-message";

export interface PlacementOption {
  key: PushPlacement;
  label: string;
  desc: string;
}

export interface DeliveryOption {
  key: PushDelivery;
  title: string;
  desc: string;
}

export const PLACEMENTS: readonly PlacementOption[] = [
  { key: "modal", label: "Modal", desc: "Centred, blocks the page" },
  { key: "banner", label: "Banner", desc: "Sticky bar at the top" },
  { key: "slide-in", label: "Slide-in", desc: "Corner card, non-blocking" },
  { key: "inline", label: "Inline", desc: "Embedded in the page" },
  { key: "mobile-push", label: "Mobile push", desc: "OS notification" },
];

export const PLACEMENT_LABEL: Record<PushPlacement, string> = {
  modal: "Modal",
  banner: "Banner",
  "slide-in": "Slide-in",
  inline: "Inline",
  "mobile-push": "Mobile push",
};

export const PLACEMENT_BLURB: Record<PushPlacement, string> = {
  modal:
    "Rendered by the SDK inside your dApp - no OS permission needed, so it reaches every connected wallet.",
  banner:
    "A sticky bar pinned to the top of your dApp - always visible, never blocks the page.",
  "slide-in":
    "A dismissible card in the corner of your dApp - noticed without blocking the page.",
  inline:
    "Rendered by the SDK inside your dApp - no OS permission needed, so it reaches every connected wallet.",
  "mobile-push":
    "Delivered as an OS notification. Requires the mobile SDK and notification permission.",
};

export const FREQUENCY_PHRASE: Record<PushFrequency, string> = {
  "once-per-wallet": "once per wallet",
  "once-per-session": "once per session",
  "every-time": "every visit",
  "until-dismissed": "until dismissed",
};

/** Selectable notification accents (persisted as the hex value). */
export const ACCENTS: readonly string[] = [
  "#4f46e5",
  "#f97316",
  "#0f172a",
  "#22c55e",
];

/** Fallbacks when a form field is still undefined. */
export const IN_APP_DEFAULTS = {
  placement: "modal",
  accent: ACCENTS[0],
  dismissible: true,
  frequency: "once-per-wallet",
  delivery: "wait-for-connect",
  trigger: "wallet-connect",
  expiresDays: "14",
  maxPerSession: "1",
  appDomain: "your-dapp.com",
  brandMark: "APP",
} as const;

export const TITLE_MAX_LENGTH = { mobile: 48, web: 80 } as const;

export const TRIGGER_OPTIONS: readonly SelectOption[] = [
  { value: "wallet-connect", label: "When a wallet connects" },
  { value: "page-view", label: "On page view" },
  { value: "manual", label: "Manually" },
];

export const FREQUENCY_OPTIONS: readonly SelectOption[] = [
  { value: "once-per-wallet", label: "Once per wallet" },
  { value: "once-per-session", label: "Once per session" },
  { value: "every-time", label: "Every visit" },
  { value: "until-dismissed", label: "Until dismissed" },
];

export const EXPIRES_OPTIONS: readonly SelectOption[] = [
  { value: "3", label: "3 days" },
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];

export const MAX_PER_SESSION_OPTIONS: readonly SelectOption[] = [
  { value: "1", label: "1 message" },
  { value: "2", label: "2 messages" },
  { value: "3", label: "3 messages" },
];

export const DELIVERY_OPTIONS: readonly DeliveryOption[] = [
  {
    key: "wait-for-connect",
    title: "Wait for connect",
    desc: "Queue per wallet and fire on their next session. Reaches wallets who aren't online now.",
  },
  {
    key: "only-now",
    title: "Only right now",
    desc: "Deliver only to wallets connected at send time. Everyone else is skipped.",
  },
];

export const DELIVERY_NOTE: Record<PushDelivery, string> = {
  "only-now":
    "Lowest reach - most wallets won't be connected the moment you press send.",
  "wait-for-connect":
    "This is why in-app beats email on view rate: the message is waiting when they arrive, not competing in an inbox.",
};

export const CTA_URL_ERROR =
  "That link type isn't allowed. Use https://, a relative path (/settings), mailto:, or a deep link (myapp://…).";
