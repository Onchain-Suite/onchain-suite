import {
  AtIcon,
  Mail01Icon,
  SmartPhone01Icon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/shared/components/common/hugeicon";

const AtSymbolIcon = hugeicon(AtIcon, "AtSymbolIcon");
const DevicePhoneMobileIcon = hugeicon(
  SmartPhone01Icon,
  "DevicePhoneMobileIcon"
);
const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");

/**
 * Compact reachable-channel glyphs shown next to a contact's name (2.7 layout):
 * which channels this contact can actually be reached on right now. The full
 * channel handles live in the contact drawer.
 */
export function ChannelDots({
  reach,
}: {
  reach: { email: boolean; push: boolean; x: boolean };
}) {
  const items: Array<{
    key: string;
    label: string;
    Icon: typeof EnvelopeIcon;
  }> = [];
  if (reach.email)
    items.push({
      key: "email",
      label: "Reachable by email",
      Icon: EnvelopeIcon,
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
      {items.map(({ key, label, Icon }) => (
        <Icon key={key} className="size-3.5" aria-label={label} />
      ))}
    </span>
  );
}
