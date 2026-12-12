"use client";

import { InviteError } from "./invite/invite-error";
import { InviteProgress } from "./invite/invite-progress";
import { InviteSuccess } from "./invite/invite-success";
import { useAcceptInvite } from "@/settings/hooks/use-accept-invite";

interface InviteAcceptViewProps {
  token: string;
}

export function InviteAcceptView({ token }: InviteAcceptViewProps) {
  const { state, goToDashboard } = useAcceptInvite(token);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        {state.phase === "success" ? (
          <InviteSuccess result={state.result} onContinue={goToDashboard} />
        ) : state.phase === "error" ? (
          <InviteError
            title={state.title}
            message={state.message}
            onContinue={goToDashboard}
          />
        ) : (
          <InviteProgress accepting={state.phase === "accepting"} />
        )}
      </div>
    </main>
  );
}

export default InviteAcceptView;
