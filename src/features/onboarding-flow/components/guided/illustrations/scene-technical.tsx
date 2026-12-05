"use client";

import {
  AtIcon,
  CheckmarkCircle02Icon,
  Mail01Icon,
  SentIcon,
  SmartPhone01Icon,
} from "@hugeicons/core-free-icons";

import { FloatingChip, IllustrationShell } from "./illustration-frame";
import { hugeicon } from "@/shared/components/common/hugeicon";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");
const AtSymbolIcon = hugeicon(AtIcon, "AtSymbolIcon");
const DevicePhoneMobileIcon = hugeicon(
  SmartPhone01Icon,
  "DevicePhoneMobileIcon"
);
const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");

const TASKS: {
  label: string;
  who: string;
  icon: typeof EnvelopeIcon;
}[] = [
  { label: "Email sending domain", who: "DNS owner", icon: EnvelopeIcon },
  {
    label: "In-app push SDK",
    who: "Frontend eng",
    icon: DevicePhoneMobileIcon,
  },
  { label: "Social channels", who: "Social admin", icon: AtSymbolIcon },
];

/** Step 2 scene: hand the technical setup to whoever holds the credentials, one message, tracked. */
export function SceneTechnical() {
  return (
    <IllustrationShell
      chips={
        <FloatingChip
          className="-right-4 -top-4"
          icon={PaperAirplaneIcon}
          title="Steps sent"
          subtitle="dev@yourteam.xyz"
        />
      }
    >
      <div className="rounded-xl border border-border p-3">
        <p className="text-muted-foreground text-[11px] font-medium">
          Setup handoff
        </p>
        <ul className="mt-3 space-y-2">
          {TASKS.map((t) => (
            <li
              key={t.label}
              className="bg-background flex items-center gap-2.5 rounded-lg border border-border px-2.5 py-2"
            >
              <span className="bg-muted text-muted-foreground flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">
                <t.icon aria-hidden className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-foreground block truncate text-sm font-medium">
                  {t.label}
                </span>
                <span className="text-muted-foreground block text-[11px]">
                  {t.who}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-primary/20 bg-primary/5 flex items-center gap-2 rounded-xl border p-3">
        <CheckCircleIcon
          aria-hidden
          className="text-primary h-5 w-5 shrink-0"
        />
        <p className="text-foreground text-xs">
          Invited as an admin. They pick up the sending domain and contracts
          from here while you keep building.
        </p>
      </div>
    </IllustrationShell>
  );
}
