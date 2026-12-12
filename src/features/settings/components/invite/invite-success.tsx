import { Button } from "@/components/ui/button";

import type { AcceptInviteResult } from "@/settings/types/organization-members";
import { formatInviteRole } from "@/settings/utils/invite-accept";

interface InviteSuccessProps {
  result: AcceptInviteResult;
  onContinue: () => void;
}

export function InviteSuccess({ result, onContinue }: InviteSuccessProps) {
  const role = formatInviteRole(result.role);
  return (
    <>
      <div
        aria-hidden="true"
        className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-success-bg text-success"
      >
        ✓
      </div>
      <h1 className="text-lg font-semibold text-foreground">
        {result.organizationName
          ? `You've joined ${result.organizationName}`
          : "Invitation accepted"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {role ? `You're in as ${role}. ` : ""}
        Your team&apos;s workspace is ready.
      </p>
      <Button className="mt-6 w-full" onClick={onContinue}>
        Go to dashboard
      </Button>
    </>
  );
}
