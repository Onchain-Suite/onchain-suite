import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

interface RosterAddButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/** The "+ Add ..." action in the header of an account settings list card. */
export function RosterAddButton({
  label,
  onClick,
  disabled,
}: RosterAddButtonProps) {
  return (
    <Button size="sm" onClick={onClick} disabled={disabled}>
      <Icon icon={PlusSignIcon} className="mr-1.5 h-4 w-4" />
      {label}
    </Button>
  );
}
