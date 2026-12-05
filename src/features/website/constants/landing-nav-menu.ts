import type { GlyphComponent } from "@/types/ui";

import {
  BellIcon,
  BoltIcon,
  CreditCardIcon,
  LinkIcon,
  PaperAirplaneIcon,
  RssIcon,
  SignalIcon,
  SparklesIcon,
  UserGroupIcon,
} from "@/website/components/landing/v2/shared/icons";

export interface MenuLinkItem {
  icon: GlyphComponent;
  title: string;
  desc: string;
  href: string;
}

export interface DevGuide {
  title: string;
  desc: string;
  href: string;
}

export const PLATFORM_ITEMS: MenuLinkItem[] = [
  {
    icon: SignalIcon,
    title: "Monitor & Normalize",
    desc: "Real-time on-chain events, one shape",
    href: "/#monitor",
  },
  {
    icon: BoltIcon,
    title: "Automations",
    desc: "Flows that fire on wallet activity",
    href: "/#automations",
  },
  {
    icon: SparklesIcon,
    title: "Intelligence",
    desc: "Ask your on-chain data anything",
    href: "/#intelligence",
  },
  {
    icon: BellIcon,
    title: "Channels",
    desc: "In-app push, email, and more",
    href: "/#channels",
  },
  {
    icon: UserGroupIcon,
    title: "Audience",
    desc: "Wallet-first profiles and segments",
    href: "/early-access",
  },
  {
    icon: PaperAirplaneIcon,
    title: "Campaigns",
    desc: "On-demand sends to on-chain segments",
    href: "/early-access",
  },
];

export const DEV_GUIDES: DevGuide[] = [
  {
    title: "Getting started",
    desc: "Set up your workspace and send in minutes",
    href: "/early-access",
  },
  {
    title: "Your first campaign",
    desc: "From on-chain segment to send",
    href: "/early-access",
  },
  {
    title: "In-app push",
    desc: "Drop-in wallet notifications",
    href: "/#developer",
  },
];
export const DEV_INTEGRATIONS: MenuLinkItem[] = [
  {
    icon: BellIcon,
    title: "In-app notifications",
    desc: "Wallet-based push",
    href: "/#channels",
  },
  {
    icon: CreditCardIcon,
    title: "Wallet & contract data",
    desc: "On-chain event sources",
    href: "/#monitor",
  },
  {
    icon: LinkIcon,
    title: "Third-party connections",
    desc: "Plug into your stack",
    href: "/#integrations",
  },
  {
    icon: RssIcon,
    title: "Webhook events",
    desc: "Real-time event stream",
    href: "/#developer",
  },
];
export const BUILD_WITH = [
  "Next.js",
  "React",
  "Node.js",
  "REST API",
  "Webhooks",
];

export type MenuId = "platform" | "developers";

// Left-to-right order of the triggers; drives the slide direction when the user
// moves between menus (platform → developers slides in from the right, and back
// from the left), and the panel's target width per menu.
export const MENU_ORDER: Record<MenuId, number> = {
  platform: 0,
  developers: 1,
};
export const MENU_WIDTH: Record<MenuId, number> = {
  platform: 720,
  developers: 640,
};

// Horizontal slide for the panel CONTENT when switching menus (resend-style).
// `dir` is +1 moving right along the nav, -1 moving left; the incoming panel
// enters from that side and the outgoing leaves to the opposite side.
export const menuSlide = {
  enter: (dir: number) => ({ x: dir >= 0 ? 26 : -26, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir >= 0 ? -26 : 26, opacity: 0 }),
};
