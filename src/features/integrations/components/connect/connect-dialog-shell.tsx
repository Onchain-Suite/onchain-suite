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
  children,
}: ConnectDialogShellProps) {
  return (
    <Dialog open={Boolean(brand) && !hidden} onOpenChange={onOpenChange}>
      <DialogContent
        {...(description ? {} : { "aria-describedby": undefined })}
        className="max-h-[90vh] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-3xl md:grid-cols-[13rem_minmax(0,1fr)] md:grid-rows-1"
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
              {children}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
