import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";

const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

interface NotificationCardProps {
  title: string;
  body: string;
  ctaLabel: string;
  accent: string;
  dismissible: boolean;
  brandMark: string;
}

/** The notification card shared by the modal/banner/slide-in/inline previews. */
export const NotificationCard = memo(function NotificationCard({
  title,
  body,
  ctaLabel,
  accent,
  dismissible,
  brandMark,
}: NotificationCardProps) {
  return (
    <div className="w-full rounded-xl border border-border bg-card p-4 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold text-primary-foreground"
          style={{ backgroundColor: accent }}
        >
          {brandMark}
        </span>
        {dismissible ? (
          <XMarkIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-muted-foreground"
          />
        ) : null}
      </div>
      <div className="mt-3 text-sm font-semibold text-foreground">
        {title || "Notification title"}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {body || "Your message preview shows here."}
      </p>
      {ctaLabel ? (
        <div className="mt-3">
          <span
            className="inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium text-primary-foreground"
            style={{ backgroundColor: accent }}
          >
            {ctaLabel}
          </span>
        </div>
      ) : null}
    </div>
  );
});
