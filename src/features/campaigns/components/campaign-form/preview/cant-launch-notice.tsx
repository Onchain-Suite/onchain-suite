"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

/** Why the send is blocked for a role that cannot launch campaigns. */
export function CantLaunchNotice() {
  return (
    <div className="flex gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4">
      <ExclamationTriangleIcon
        aria-hidden="true"
        className="mt-0.5 h-5 w-5 shrink-0 text-warning"
      />
      <p className="text-sm leading-relaxed text-warning">
        You can&apos;t send this campaign yet. Your role can&apos;t launch
        campaigns for this organization - ask an admin to send, or check your
        sending domain in Integrations → Channels.
      </p>
    </div>
  );
}
