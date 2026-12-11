"use client";

import { useState } from "react";
import { toast } from "sonner";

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

import type { IndexerProvider } from "@/integrations/contracts";
import { INDEXER_PROVIDER_COPY } from "@/integrations/utils/indexer-streams";

type Action = "rotate" | "remove";

export interface IndexerEndpointActionsProps {
  provider: IndexerProvider;
  onRotate: (callbacks: Callbacks) => void;
  onRemove: (callbacks: Callbacks) => void;
  pending: boolean;
}

interface Callbacks {
  onSuccess: () => void;
  onError: (e: Error) => void;
}

interface ConfirmCopy {
  title: (label: string) => string;
  body: (label: string) => string;
  cta: string;
}

const CONFIRM: Record<Action, ConfirmCopy> = {
  rotate: {
    title: (l) => `Rotate the ${l} webhook URL?`,
    body: (l) =>
      `You get a new URL and the current one stops working straight away, so ${l} deliveries fail until you paste the new one in.`,
    cta: "Rotate URL",
  },
  remove: {
    title: (l) => `Remove the ${l} webhook URL?`,
    body: (l) =>
      `The URL stops working and deliveries from ${l} are refused. You can create a new one later.`,
    cta: "Remove",
  },
};

/** Rotate or remove a URL, each behind a confirm: both break the URL the
 *  provider is posting to. */
export function IndexerEndpointActions({
  provider,
  onRotate,
  onRemove,
  pending,
}: IndexerEndpointActionsProps) {
  const [confirming, setConfirming] = useState<Action | null>(null);
  const { label } = INDEXER_PROVIDER_COPY[provider];
  const copy = confirming ? CONFIRM[confirming] : null;

  const run = () => {
    const action = confirming;
    if (!action) return;
    const callbacks: Callbacks = {
      onSuccess: () =>
        toast.success(
          action === "rotate"
            ? `New ${label} URL ready. Paste it into ${label}.`
            : `${label} webhook URL removed`
        ),
      onError: (e) => toast.error(e.message),
    };
    if (action === "rotate") onRotate(callbacks);
    else onRemove(callbacks);
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => setConfirming("rotate")}
        >
          Rotate URL
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground"
          disabled={pending}
          onClick={() => setConfirming("remove")}
        >
          Remove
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
            <AlertDialogTitle>{copy?.title(label)}</AlertDialogTitle>
            <AlertDialogDescription>{copy?.body(label)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={run}>{copy?.cta}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
