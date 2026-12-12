"use client";

import { Button } from "@/components/ui/button";

interface TwoFactorSettingRowProps {
  enabled: boolean;
  onManage: () => void;
}

/** The 2FA block inside the password editor. */
const TwoFactorSettingRow = ({
  enabled,
  onManage,
}: TwoFactorSettingRowProps) => (
  <div className="rounded-2xl border border-border/60 bg-background/60 p-4">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="text-sm font-medium text-foreground">
          Two-factor authentication
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Add another layer of protection to your account.
        </p>
      </div>
      <Button
        variant="outline"
        onClick={onManage}
        className="rounded-xl border-border/80 text-foreground hover:bg-muted hover:text-foreground"
      >
        {enabled ? "Manage 2FA" : "Enable 2FA"}
      </Button>
    </div>
  </div>
);

export default TwoFactorSettingRow;
