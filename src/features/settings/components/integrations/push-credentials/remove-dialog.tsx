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

import { useRemoveCredentialMutation } from "@/settings/hooks/use-push-credentials-mutations";
import type { PushProvider } from "@/settings/push-credentials.service";

interface RemoveDialogProps {
  provider: PushProvider | null;
  onOpenChange: (o: boolean) => void;
  orgId?: string;
  onDone: () => void;
}

export const RemoveDialog = memo(function RemoveDialog({
  provider,
  onOpenChange,
  orgId,
  onDone,
}: RemoveDialogProps) {
  const mutation = useRemoveCredentialMutation({
    orgId,
    onDone,
    onClose: () => onOpenChange(false),
  });
  const platform = provider === "fcm" ? "Android" : "iOS";
  return (
    <Dialog open={provider !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remove {platform} push credential?</DialogTitle>
          <DialogDescription>
            {platform} notifications will stop immediately. You can add a new
            credential at any time.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep it
          </Button>
          <Button
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() => provider && mutation.mutate(provider)}
          >
            {mutation.isPending ? "Removing…" : `Remove ${platform} credential`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});
