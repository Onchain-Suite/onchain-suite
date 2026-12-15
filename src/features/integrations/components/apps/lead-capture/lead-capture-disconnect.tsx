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
import { Button, buttonVariants } from "@/components/ui/button";

export interface LeadCaptureDisconnectProps {
  name: string;
  /** What happens, one sentence a line. */
  consequences: readonly string[];
  pending: boolean;
  onConfirm: () => void;
}

/** Disconnect a lead capture app behind a confirm that says plainly what
 *  stops and what stays. */
export function LeadCaptureDisconnect({
  name,
  consequences,
  pending,
  onConfirm,
}: LeadCaptureDisconnectProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="self-start text-muted-foreground"
        disabled={pending}
        onClick={() => setOpen(true)}
      >
        {pending ? "Disconnecting…" : `Disconnect ${name}`}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {name}?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-2">
                {consequences.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={onConfirm}
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
