"use client";

import { memo } from "react";

import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

import type { UserProfilePreferenceField } from "@/settings/types/user-profile";

interface ProfilePreferenceFieldsProps {
  preferences: UserProfilePreferenceField[];
  zkIntegration: boolean;
  onPreferenceChange: (
    id: UserProfilePreferenceField["id"],
    value: boolean
  ) => void;
  onZkIntegrationChange: (value: boolean) => void;
}

const ProfilePreferenceFields = memo(function ProfilePreferenceFields({
  preferences,
  zkIntegration,
  onPreferenceChange,
  onZkIntegrationChange,
}: ProfilePreferenceFieldsProps) {
  return (
    <div className="rounded-2xl border border-border/60 bg-background/60 p-4">
      <div className="space-y-4">
        {preferences.map((preference) => (
          <div
            key={preference.id}
            className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="text-sm font-medium text-foreground">
                {preference.label}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Stored in your profile settings.
              </p>
            </div>
            <Switch
              checked={preference.value}
              onCheckedChange={(value) =>
                onPreferenceChange(preference.id, value)
              }
            />
          </div>
        ))}

        <div className="flex flex-col gap-4 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-medium text-foreground">
              ZK integration
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Enable zero-knowledge powered profile integrations for your
              account.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge
              variant={zkIntegration ? "default" : "outline"}
              className="rounded-full"
            >
              {zkIntegration ? "Enabled" : "Disabled"}
            </Badge>
            <Switch
              checked={zkIntegration}
              onCheckedChange={onZkIntegrationChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

export default ProfilePreferenceFields;
