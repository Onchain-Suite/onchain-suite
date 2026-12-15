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

import type { CommerceProvider } from "@/integrations/contracts";
import { useCommerceMutations } from "@/integrations/hooks/use-commerce";
import {
  COMMERCE_LABEL,
  commerceErrorText,
} from "@/integrations/utils/commerce";
import { isNotDeployed } from "@/integrations/utils/connection-errors";

/** What disconnecting does to the contacts, per store. Shopify's terms
 *  require the deletion; WooCommerce leaves its keys with the merchant. */
const CONSEQUENCE: Record<CommerceProvider, string[]> = {
  shopify: [
    "Shopify requires us to delete contacts that came only from Shopify, about 48 hours after you disconnect.",
    "Contacts your team tagged, edited or gave a wallet, and contacts that also came from somewhere else, are kept. Only their Shopify data is removed.",
  ],
  woocommerce: [
    "Your contacts stay. We remove our webhooks from the store, so new customers and orders stop arriving.",
    "The API keys stay in WooCommerce. Revoke them under WooCommerce → Settings → Advanced → REST API if you no longer want them.",
  ],
};

export interface CommerceDisconnectProps {
  provider: CommerceProvider;
  /** Offer "Pause sync instead" in the same dialog. */
  canPause: boolean;
}

/** Disconnect a store behind a confirm that says plainly what happens to
 *  its contacts, with pausing offered as the gentler option. */
export function CommerceDisconnect({
  provider,
  canPause,
}: CommerceDisconnectProps) {
  const { disconnect, pause } = useCommerceMutations(provider);
  const [open, setOpen] = useState(false);
  const label = COMMERCE_LABEL[provider];

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="self-start text-muted-foreground"
        disabled={disconnect.isPending}
        onClick={() => setOpen(true)}
      >
        Disconnect {label}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {label}?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-2">
                {CONSEQUENCE[provider].map((line) => (
                  <p key={line}>{line}</p>
                ))}
                {canPause ? (
                  <p>
                    To stop new data for a while instead, pause the sync.
                    Nothing is deleted while it&apos;s paused, opt-outs still
                    apply, and resuming catches up without starting Loops.
                  </p>
                ) : null}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {canPause ? (
              <Button
                variant="outline"
                disabled={pause.isPending}
                onClick={() =>
                  pause.mutate(undefined, {
                    onSuccess: () => {
                      toast.success("Sync paused");
                      setOpen(false);
                    },
                    onError: (e) =>
                      toast.error(
                        isNotDeployed(e)
                          ? "Pausing isn't available on this server yet."
                          : commerceErrorText(e)
                      ),
                  })
                }
              >
                Pause sync instead
              </Button>
            ) : null}
            <AlertDialogAction asChild>
              <Button
                variant="destructive"
                onClick={() =>
                  disconnect.mutate(undefined, {
                    onSuccess: () => toast.success(`${label} disconnected`),
                    onError: (e) => toast.error(commerceErrorText(e)),
                  })
                }
              >
                Disconnect
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
