import Link from "next/link";

import { Button } from "@/components/ui/button";

import { RosterAddButton } from "./roster-add-button";
import { BILLING_HREF } from "./team-seats";

interface TeamHeaderActionProps {
  /** No seat is free: the next step is adding one, not an invite. */
  seatsFull: boolean;
  /** The invite form is already open, so the button is not offered. */
  inviting: boolean;
  disabled: boolean;
  onInvite: () => void;
}

/** The team card's header button: Add a seat when full, else Invite member. */
export function TeamHeaderAction({
  seatsFull,
  inviting,
  disabled,
  onInvite,
}: TeamHeaderActionProps) {
  if (seatsFull) {
    return (
      <Button size="sm" asChild>
        <Link href={BILLING_HREF}>Add a seat</Link>
      </Button>
    );
  }
  if (inviting) return null;
  return (
    <RosterAddButton
      label="Invite member"
      onClick={onInvite}
      disabled={disabled}
    />
  );
}
