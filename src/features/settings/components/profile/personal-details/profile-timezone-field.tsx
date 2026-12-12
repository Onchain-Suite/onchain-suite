"use client";

import { memo, useId } from "react";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { TimezoneEntry } from "@/lib/timezone-api";

interface ProfileTimezoneFieldProps {
  value: string;
  timezones: TimezoneEntry[];
  loading: boolean;
  onChange: (timezone: string) => void;
}

const ProfileTimezoneField = memo(function ProfileTimezoneField({
  value,
  timezones,
  loading,
  onChange,
}: ProfileTimezoneFieldProps) {
  const id = useId();

  return (
    <div className="space-y-3">
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        Timezone
      </Label>
      <Select value={value} onValueChange={onChange} disabled={loading}>
        <SelectTrigger
          id={id}
          className="h-12 border-border/80 bg-background text-foreground"
        >
          <SelectValue
            placeholder={loading ? "Loading timezones..." : "Select timezone"}
          />
        </SelectTrigger>
        <SelectContent>
          {timezones.map((tz) => (
            <SelectItem key={tz.id} value={tz.id}>
              {tz.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
});

export default ProfileTimezoneField;
