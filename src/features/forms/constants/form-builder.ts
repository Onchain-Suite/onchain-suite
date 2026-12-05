import {
  AtIcon,
  Mail01Icon,
  Menu01Icon,
  SignalIcon as SignalGlyph,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import type { FormTrigger } from "../forms.service";
import type { FieldPaletteItem } from "../types/form-builder";

const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const Bars3BottomLeftIcon = hugeicon(Menu01Icon, "Bars3BottomLeftIcon");
const AtSymbolIcon = hugeicon(AtIcon, "AtSymbolIcon");
const SignalIcon = hugeicon(SignalGlyph, "SignalIcon");
const WalletIcon = hugeicon(Wallet01Icon, "WalletIcon");

export const MAX_STEPS = 6;

/** Palette of addable fields. Wallet + social are identity-only. */
export const FIELD_PALETTE: FieldPaletteItem[] = [
  {
    type: "email",
    label: "Email",
    icon: EnvelopeIcon,
    defaultLabel: "Email address",
  },
  {
    type: "text",
    label: "Short text",
    icon: Bars3BottomLeftIcon,
    defaultLabel: "Your answer",
  },
  {
    type: "x",
    label: "Link X",
    icon: AtSymbolIcon,
    defaultLabel: "X (Twitter)",
    identityOnly: true,
  },
  {
    type: "farcaster",
    label: "Link Farcaster",
    icon: SignalIcon,
    defaultLabel: "Farcaster",
    identityOnly: true,
  },
  {
    type: "wallet",
    label: "Connect wallet",
    icon: WalletIcon,
    defaultLabel: "Wallet",
    identityOnly: true,
  },
];

export const PAGE_OPTIONS = [
  "All pages",
  "Homepage only",
  "Specific paths…",
  "Everywhere except checkout",
];

export const FREQ_OPTIONS = [
  "Once per visitor",
  "Once per session",
  "Every visit",
  "Until submitted",
];

export interface TriggerOption {
  value: FormTrigger;
  label: string;
}

export const TRIGGER_OPTIONS: TriggerOption[] = [
  { value: "load", label: "On page load" },
  { value: "delay", label: "After a delay" },
  { value: "scroll", label: "On scroll depth" },
  { value: "exit", label: "On exit intent" },
];

export const BUILDER_TABS = ["build", "submissions", "share"] as const;
export const BUILD_TABS = ["fields", "display", "settings"] as const;
export const MOBILE_PANES = ["edit", "preview"] as const;
