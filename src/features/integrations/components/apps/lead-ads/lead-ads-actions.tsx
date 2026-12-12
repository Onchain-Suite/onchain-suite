"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Action = "rotate" | "remove";

interface ConfirmCopy {
  title: string;
  body: string;
  cta: string;
}

const CONFIRM: Record<Action, ConfirmCopy> = {
  rotate: {
    title: "Rotate the webhook URL and key?",
    body: "You get a new URL and key, and the old URL stops working straight away. Leads from Google Ads fail until you paste the new ones into every lead form.",
    cta: "Rotate",
  },
  remove: {
    title: "Disconnect Google Lead Ads?",
    body: "The URL stops working and Google Ads can no longer send leads here. Contacts already received stay.",
    cta: "Disconnect",
  },
};

export interface LeadAdsActionsProps {
  pending: boolean;
  onRotate: () => void;
  onRemove: () => void;
}

/** Rotate or disconnect, each behind a confirm: both break the live URL. */
export function LeadAdsActions({
  pending,
  onRotate,
  onRemove,
}: LeadAdsActionsProps) {
  const [confirming, setConfirming] = useState<Action | null>(null);
  const copy = confirming ? CONFIRM[confirming] : null;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => setConfirming("rotate")}
        >
          Rotate URL and key
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground"
          disabled={pending}
          onClick={() => setConfirming("remove")}
        >
          Disconnect
        </Button>
      </div>
      <AlertDialog
        open={Boolean(confirming)}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{copy?.title}</AlertDialogTitle>
            <AlertDialogDescription>{copy?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                confirming === "rotate" ? onRotate() : onRemove()
              }
            >
              {copy?.cta}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
