import {
  AtIcon,
  Mail01Icon,
  SmartPhone01Icon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import {
  EMAIL_OPT_OUT_LABEL,
  type EmailOptOut,
} from "@/audience/utils/email-opt-out";

const AtSymbolIcon = hugeicon(AtIcon, "AtSymbolIcon");
const DevicePhoneMobileIcon = hugeicon(
  SmartPhone01Icon,
  "DevicePhoneMobileIcon"
);
const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");

interface ReachDot {
  key: string;
  label: string;
  Icon: typeof EnvelopeIcon;
  /** On file but not sendable (an opted-out email): drawn muted. */
  off?: boolean;
}

export interface ChannelDotsProps {
  reach: { email: boolean; push: boolean; x: boolean };
  /** Why email is off although the address is on file, if it is. */
  emailOptOut?: EmailOptOut | null;
}

/**
 * Compact reachable-channel glyphs shown next to a contact's name (2.7 layout):
 * which channels this contact can actually be reached on right now. An
 * unsubscribed or suppressed email stays as a muted glyph that says why. The
 * full channel handles live in the contact drawer.
 */
export function ChannelDots({ reach, emailOptOut }: ChannelDotsProps) {
  const items: ReachDot[] = [];
  if (reach.email)
    items.push({
      key: "email",
      label: "Reachable by email",
      Icon: EnvelopeIcon,
    });
  else if (emailOptOut)
    items.push({
      key: "email",
      label: `Email: ${EMAIL_OPT_OUT_LABEL[emailOptOut]}`,
      Icon: EnvelopeIcon,
      off: true,
    });
  if (reach.push)
    items.push({
      key: "push",
      label: "Reachable by in-app push",
      Icon: DevicePhoneMobileIcon,
    });
  if (reach.x)
    items.push({ key: "x", label: "Reachable on X", Icon: AtSymbolIcon });
  if (items.length === 0) return null;
  return (
    <span className="flex items-center gap-1 text-muted-foreground">
      {items.map(({ key, label, Icon, off }) =>
        off ? (
          <span
            key={key}
            title={label}
            className="flex text-muted-foreground/40"
          >
            <Icon className="size-3.5" aria-label={label} />
          </span>
        ) : (
          <Icon key={key} className="size-3.5" aria-label={label} />
        )
      )}
    </span>
  );
}
