import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { ASSIGNABLE_ROLES } from "@/settings/constants/team";
import type { AssignableRole } from "@/settings/organization-members.service";
import { roleOptionLabel } from "@/settings/utils/team-roster";

interface TeamRoleSelectProps {
  value: AssignableRole;
  onChange: (role: AssignableRole) => void;
  triggerClassName: string;
}

export function TeamRoleSelect({
  value,
  onChange,
  triggerClassName,
}: TeamRoleSelectProps) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as AssignableRole)}>
      <SelectTrigger className={triggerClassName}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ASSIGNABLE_ROLES.map((role) => (
          <SelectItem key={role} value={role}>
            {roleOptionLabel(role)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
