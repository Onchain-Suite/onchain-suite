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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { ExternalLink } from "./external-link";
import { SaveResult } from "./save-result";
import {
  FILE_INPUT_CLASS,
  FIREBASE_URL,
} from "@/settings/constants/push-credentials";
import { usePushCredentialsFcmForm } from "@/settings/hooks/use-push-credentials-fcm-form";

interface FcmDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  orgId?: string;
  onSaved: () => void;
}

export const FcmDialog = memo(function FcmDialog({
  open,
  onOpenChange,
  orgId,
  onSaved,
}: FcmDialogProps) {
  const form = usePushCredentialsFcmForm({
    orgId,
    onSaved,
    onClose: () => onOpenChange(false),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Android push (FCM)</DialogTitle>
          <DialogDescription>
            In{" "}
            <ExternalLink href={FIREBASE_URL}>
              Firebase Console → Project Settings → Service accounts
            </ExternalLink>
            , generate a new private key and upload the JSON here.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Service account JSON</Label>
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => form.onFile(e.target.files?.[0])}
              className={FILE_INPUT_CLASS}
            />
            {form.fileName ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  Loaded {form.fileName}
                </p>
                <Button variant="ghost" size="sm" onClick={form.clearFile}>
                  Remove file
                </Button>
              </div>
            ) : (
              <Textarea
                value={form.json}
                onChange={(e) => form.setJson(e.target.value)}
                rows={4}
                placeholder='…or paste the { "type": "service_account", … } JSON'
                className="font-mono text-xs"
              />
            )}
          </div>

          {form.result ? <SaveResult cred={form.result} /> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            onClick={form.submit}
            disabled={!form.canSubmit || form.isPending}
          >
            {form.isPending ? "Verifying…" : "Save & verify"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});
