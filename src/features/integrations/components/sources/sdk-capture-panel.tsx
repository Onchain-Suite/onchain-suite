"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { CopyButton } from "@/components/common/copy-button";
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

import { SDK_INSTALL } from "@/integrations/data/sdk-capture";
import {
  useConnection,
  useConnectionMutations,
} from "@/integrations/hooks/use-connections";
import type { DataSource, SdkCaptureGuide } from "@/integrations/types/sources";

/** Publishable keys live with the in-app push channel. */
const KEYS_HREF = "/integrations?tab=channels&channel=push";

export interface SdkCapturePanelProps {
  source: DataSource;
  guide: SdkCaptureGuide;
}

/**
 * Setup for a wallet-auth vendor with no user API and no signup webhooks:
 * nothing to paste, so this says why and shows the few lines that hand the
 * connected address to our SDK. A key an org saved here before stays
 * readable, with a way to remove it.
 */
export function SdkCapturePanel({ source, guide }: SdkCapturePanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {source.name} has no API that lists your users, so wallets come in
        through our SDK when they connect in your app.
      </p>
      <CodeBlock label="Install" code={SDK_INSTALL} />
      <CodeBlock
        label={`After connect: ${guide.hook} gives the address`}
        code={guide.snippet}
      />
      <p className="text-xs text-muted-foreground">
        Only the wallet comes through this way. Emails and social logins stay
        with {source.name}.
      </p>
      <Button asChild size="sm" variant="outline" className="self-start">
        <Link href={KEYS_HREF}>Get a publishable key</Link>
      </Button>
      <SavedKeyNote source={source} />
    </div>
  );
}

interface CodeBlockProps {
  label: string;
  code: string;
}

function CodeBlock({ label, code }: CodeBlockProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <CopyButton value={code} label={`Copy ${label.toLowerCase()}`} />
      </div>
      <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
        {code}
      </pre>
    </div>
  );
}

/** A key saved when this source still asked for one: kept, but unused. */
function SavedKeyNote({ source }: { source: DataSource }) {
  const { connection } = useConnection(source.id);
  const { remove } = useConnectionMutations();
  const [confirming, setConfirming] = useState(false);
  if (!connection) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
      <p className="flex-1 text-xs text-muted-foreground">
        A {source.name} key you saved earlier is still stored. Nothing reads it,
        so you can remove it.
      </p>
      <Button
        size="sm"
        variant="ghost"
        className="text-muted-foreground"
        onClick={() => setConfirming(true)}
      >
        Remove key
      </Button>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove the {source.name} key?</AlertDialogTitle>
            <AlertDialogDescription>
              The stored key is deleted. Contacts already here stay, and wallets
              keep arriving through the SDK.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                remove.mutate(source.id, {
                  onSuccess: () => toast.success(`${source.name} key removed`),
                  onError: (e) => toast.error(e.message),
                })
              }
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
