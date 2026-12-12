"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { DefinitionGrid, SettingsCard } from "../settings-card";
import { CONSENT_COPY } from "@/settings/constants/privacy";

const ConsentCard = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <SettingsCard
        title="Consent"
        description="What wallets agree to when they link"
        action={
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            View consent copy
          </Button>
        }
      >
        <DefinitionGrid
          items={[
            {
              label: "Opt-in required",
              value: "Yes - no link without explicit consent",
            },
            { label: "Channels covered", value: "Email, X, Farcaster" },
          ]}
        />
      </SettingsCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Consent copy</DialogTitle>
            <DialogDescription>
              Shown to a wallet the first time it links a contact channel.
            </DialogDescription>
          </DialogHeader>
          <div className="whitespace-pre-line rounded-xl border border-border/60 bg-muted/30 p-4 text-sm leading-6 text-foreground">
            {CONSENT_COPY}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ConsentCard;
