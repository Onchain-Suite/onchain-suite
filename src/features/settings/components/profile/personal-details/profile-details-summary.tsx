import { NoValue } from "@/components/common/no-value";
import { Badge } from "@/components/ui/badge";

import { DefinitionGrid } from "@/settings/components/settings-card";
import type { UserProfilePreferenceField } from "@/settings/types/user-profile";
import {
  emailLabel,
  fullNameLabel,
  timezoneLabel,
} from "@/settings/utils/profile-details";

interface ProfileDetailsSummaryProps {
  fullName: string | undefined;
  email: string;
  timezone: string;
  preferences: UserProfilePreferenceField[];
}

const ProfileDetailsSummary = ({
  fullName,
  email,
  timezone,
  preferences,
}: ProfileDetailsSummaryProps) => (
  <div className="space-y-6">
    <DefinitionGrid
      items={[
        { label: "Full name", value: fullNameLabel(fullName) },
        { label: "Email", value: emailLabel(email) },
        { label: "Timezone", value: timezoneLabel(timezone) ?? <NoValue /> },
      ]}
    />

    {preferences.length > 0 ? (
      <div className="rounded-2xl border border-border/60 bg-background/60 p-4">
        <p className="mb-3 text-sm font-medium text-muted-foreground">
          Email preferences
        </p>
        <div className="space-y-2">
          {preferences.map((preference) => (
            <div
              key={preference.id}
              className="flex items-center justify-between gap-3"
            >
              <span className="text-sm text-foreground">
                {preference.label}
              </span>
              <Badge
                variant={preference.value ? "default" : "outline"}
                className="rounded-full"
              >
                {preference.value ? "Enabled" : "Disabled"}
              </Badge>
            </div>
          ))}
        </div>
      </div>
    ) : null}
  </div>
);

export default ProfileDetailsSummary;
