import {
  ChartDecreaseIcon,
  CursorMagicSelection01Icon,
  Diamond01Icon,
  GiftIcon,
  Moon02Icon,
  TaskDaily01Icon,
  Undo02Icon,
  Wallet01Icon,
  WavingHand01Icon,
} from "@hugeicons/core-free-icons";

import type { IconSvgElement } from "@/components/common";

import { protocolTemplates } from "../data/protocol-templates";
import { groupPlaysByFamily } from "../utils/plays";

/** A line icon per standard Loop; anything new gets the generic one. */
export const LOOP_ICON: Record<string, IconSvgElement> = {
  "welcome-series": WavingHand01Icon,
  "new-holder-onboarding": Wallet01Icon,
  "lead-nurture": TaskDaily01Icon,
  "after-a-purchase": GiftIcon,
  "follow-up-on-interest": CursorMagicSelection01Icon,
  "vip-holders": Diamond01Icon,
  "win-back-quiet-wallets": Undo02Icon,
  "save-a-withdrawal": ChartDecreaseIcon,
  "sunset-unengaged": Moon02Icon,
};

/** The standard Loops, grouped by what they are for. */
export const LOOP_GROUPS = groupPlaysByFamily(protocolTemplates);

export const NEW_LOOP_COPY = {
  subtitle:
    "Describe it, start from a standard Loop, or build it step by step.",
  describe: {
    title: "Describe it",
    description: "Write the flow in a few sentences and get a Loop to adjust.",
  },
  scratch: {
    title: "Start from scratch",
    description:
      "Pick how people come in, then add steps with the + where they go.",
  },
} as const;

export const NEW_LOOP_SCRATCH_HREF = "/automations/new-id";
