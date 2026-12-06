import { memo } from "react";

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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { ExternalLink } from "./external-link";
import { SaveResult } from "./save-result";
import {
  APPLE_KEYS_URL,
  FILE_INPUT_CLASS,
} from "@/settings/constants/push-credentials";
import { usePushCredentialsApnsForm } from "@/settings/hooks/use-push-credentials-apns-form";
import type { PushCredential } from "@/settings/push-credentials.service";

interface ApnsDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  orgId?: string;
  existing: PushCredential | null;
  onSaved: () => void;
}

export const ApnsDialog = memo(function ApnsDialog({
  open,
  onOpenChange,
  orgId,
  existing,
  onSaved,
}: ApnsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {/* Mounted only while open, so the prefill reads the current
            `existing` each time the dialog opens. */}
        <ApnsDialogBody
          onOpenChange={onOpenChange}
          orgId={orgId}
          existing={existing}
          onSaved={onSaved}
        />
      </DialogContent>
    </Dialog>
  );
});

type ApnsDialogBodyProps = Omit<ApnsDialogProps, "open">;

function ApnsDialogBody({
  onOpenChange,
  orgId,
  existing,
  onSaved,
}: ApnsDialogBodyProps) {
  const form = usePushCredentialsApnsForm({
    existing,
    orgId,
    onSaved,
    onClose: () => onOpenChange(false),
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>iOS push (APNs)</DialogTitle>
        <DialogDescription>
          Create a key in{" "}
          <ExternalLink href={APPLE_KEYS_URL}>
            Apple Developer → Keys
          </ExternalLink>{" "}
          with APNs enabled. The .p8 downloads once and can&apos;t be
          re-downloaded, so keep it safe.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>APNs key (.p8)</Label>
          <input
            type="file"
            accept=".p8,text/plain"
            onChange={(e) => form.onFile(e.target.files?.[0])}
            className={FILE_INPUT_CLASS}
          />
          <Textarea
            value={form.privateKey}
            onChange={(e) => form.onKeyText(e.target.value)}
            rows={3}
            placeholder="…or paste the -----BEGIN PRIVATE KEY----- contents"
            className="font-mono text-xs"
          />
          {form.fileName ? (
            <p className="text-xs text-muted-foreground">
              Loaded {form.fileName}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="apns-keyid">Key ID</Label>
            <Input
              id="apns-keyid"
              value={form.keyId}
              onChange={(e) => form.setKeyId(e.target.value)}
              placeholder="ABC1234567"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="apns-teamid">Team ID</Label>
            <Input
              id="apns-teamid"
              value={form.teamId}
              onChange={(e) => form.setTeamId(e.target.value)}
              placeholder="DEF8901234"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="apns-bundle">Bundle ID</Label>
          <Input
            id="apns-bundle"
            value={form.bundleId}
            onChange={(e) => form.setBundleId(e.target.value)}
            placeholder="com.example.app"
          />
        </div>

        <label className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
          <span className="text-sm">
            <span className="font-medium text-foreground">Sandbox</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Turn on only while testing with a development build from Xcode.
              Production and TestFlight builds need this off.
            </span>
          </span>
          <Switch checked={form.sandbox} onCheckedChange={form.setSandbox} />
        </label>

        {form.result ? <SaveResult cred={form.result} /> : null}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
        <Button onClick={form.submit} disabled={!form.valid || form.isPending}>
          {form.isPending ? "Verifying…" : "Save & verify"}
        </Button>
      </DialogFooter>
    </>
  );
}
