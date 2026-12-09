"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useSession } from "@/lib/auth-client";

import { accountQueries } from "@/settings";
import type { SimulatorAddresses } from "@/transactional/contracts";
import { useTemplateActions } from "@/transactional/hooks/use-templates";
import { previewVariables } from "@/transactional/utils/templates";

export interface SendTestDialogProps {
  open: boolean;
  templateId: string;
  /** The preview's typed values, so the test matches what is on screen. */
  values: Record<string, string>;
  /** Draft T6 addresses, when served. */
  simulator: SimulatorAddresses | null;
  onClose: () => void;
}

/**
 * Send the draft, as it stands and unpublished, to a teammate (the backend
 * refuses anyone else) or a simulator address once those exist. It is an
 * ordinary live send: every check runs and it shows in the message log.
 */
export function SendTestDialog({
  open,
  templateId,
  values,
  simulator,
  onClose,
}: SendTestDialogProps) {
  const { organizationId } = useAccountOrg();
  const { data: session } = useSession();
  const me = session?.user?.email ?? "";
  const members = useQuery({
    ...accountQueries.members(organizationId),
    enabled: open && Boolean(organizationId),
  });
  const { sendTest } = useTemplateActions();
  const [to, setTo] = useState("");

  useEffect(() => {
    if (open) setTo((v) => v || me);
  }, [open, me]);

  const allowed = useMemo(() => {
    const emails = (members.data?.members ?? []).map((m) =>
      m.email.toLowerCase()
    );
    if (me) emails.push(me.toLowerCase());
    if (simulator) emails.push(...Object.values(simulator));
    return new Set(emails);
  }, [members.data, me, simulator]);

  const target = to.trim().toLowerCase();
  // While the roster loads, let the backend decide.
  const known = members.isSuccess ? allowed.has(target) : target.includes("@");
  const chips = [
    me,
    ...(simulator ? [simulator.delivered, simulator.bounced] : []),
  ].filter(Boolean);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !sendTest.isPending && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send a test</DialogTitle>
          <DialogDescription>
            The draft is sent as it stands, unpublished, with the preview&apos;s
            values. It goes to your team
            {simulator ? " or a test address" : ""}, nobody else.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tx-test-to">Send to</Label>
          <Input
            id="tx-test-to"
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          {target && members.isSuccess && !known ? (
            <p className="text-[12px] text-error" role="alert">
              Tests go to members of this workspace
              {simulator ? " or a test address" : ""}.
            </p>
          ) : null}
          {chips.length ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {chips.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setTo(a)}
                  className="rounded-md border border-line-subtle px-2 py-0.5 font-mono text-[11.5px] text-ink-secondary transition-colors hover:bg-tint-hover"
                >
                  {a}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={sendTest.isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            disabled={!known || sendTest.isPending}
            onClick={() =>
              sendTest.mutate(
                {
                  key: templateId,
                  input: { to: to.trim(), variables: previewVariables(values) },
                },
                { onSuccess: onClose }
              )
            }
          >
            {sendTest.isPending ? "Sending…" : "Send test"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
