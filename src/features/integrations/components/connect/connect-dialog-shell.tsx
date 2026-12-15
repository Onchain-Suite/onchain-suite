"use client";

import type { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { type BrandIdentity, BrandPanel } from "./brand-panel";
import {
  ConnectFactsContext,
  type ConnectFactsMode,
} from "@/integrations/hooks/use-connect-facts";

export interface ConnectDialogShellProps {
  /** The vendor being connected; null closes the dialog. */
  brand: BrandIdentity | null;
  onOpenChange: (open: boolean) => void;
  /** "Connect Mailchimp to migrate". */
  title: ReactNode;
  /** One sentence on what happens. */
  description?: ReactNode;
  /** Hide the dialog while something else is on top (Google's picker). */
  hidden?: boolean;
  /** How much the connect panels inside say about themselves: `compact`
   *  (one "Who should connect" line) unless the dialog lists the facts
   *  itself (`none`). */
  facts?: Exclude<ConnectFactsMode, "full">;
  children?: ReactNode;
}

/**
 * Every integration's connect dialog: the brand panel on the left (a strip
 * across the top on a phone), then the title, a sentence on what happens and
 * the integration's own panel on the right. Only the right side scrolls.
 */
export function ConnectDialogShell({
  brand,
  onOpenChange,
  title,
  description,
  hidden = false,
  facts = "compact",
  children,
}: ConnectDialogShellProps) {
  return (
    <Dialog open={Boolean(brand) && !hidden} onOpenChange={onOpenChange}>
      <DialogContent
        {...(description ? {} : { "aria-describedby": undefined })}
        className="max-h-[90vh] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-3xl md:max-w-4xl md:grid-cols-[16rem_minmax(0,1fr)] md:grid-rows-1"
      >
        {brand ? (
          <>
            <BrandPanel brand={brand} />
            <div className="flex min-h-0 flex-col gap-5 overflow-y-auto p-6">
              <DialogHeader className="gap-1.5 pr-6 text-left">
                <DialogTitle>{title}</DialogTitle>
                {description ? (
                  <DialogDescription>{description}</DialogDescription>
                ) : null}
              </DialogHeader>
              <ConnectFactsContext.Provider value={facts}>
                {children}
              </ConnectFactsContext.Provider>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
