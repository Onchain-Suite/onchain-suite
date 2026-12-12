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

import { useConnectionMutations } from "@/integrations/hooks/use-connections";

export interface AppDisconnectProps {
  id: string;
  name: string;
  /** What stops once it is disconnected, in one sentence. */
  consequence: string;
}

/** Disconnect an OAuth app, behind a confirm. */
export function AppDisconnect({ id, name, consequence }: AppDisconnectProps) {
  const { remove } = useConnectionMutations();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="text-muted-foreground"
        disabled={remove.isPending}
        onClick={() => setOpen(true)}
      >
        Disconnect
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {name}?</AlertDialogTitle>
            <AlertDialogDescription>{consequence}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                remove.mutate(id, {
                  onSuccess: () => toast.success(`${name} disconnected`),
                  onError: (e) => toast.error(e.message),
                })
              }
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
