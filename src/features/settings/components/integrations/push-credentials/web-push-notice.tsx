import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";

import { StatusPill } from "@/settings/components/settings-card";

export const WebPushNotice = memo(function WebPushNotice() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/30 p-4">
      <Icon
        icon={CheckmarkCircle02Icon}
        className="mt-0.5 size-5 shrink-0 text-success"
      />
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-foreground">Web push</p>
          <StatusPill tone="success">Active</StatusPill>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          No setup required. Reaches browsers and phones, including iOS
          home-screen apps.
        </p>
      </div>
    </div>
  );
});
