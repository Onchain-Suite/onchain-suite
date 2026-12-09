"use client";

import { LimitsCard } from "./limits-card";
import { RecipientsCard } from "./recipients-card";
import { SendingCard } from "./sending-card";
import { TestAddressesCard } from "./test-addresses-card";
import { TrackingCard } from "./tracking-card";
import { useTransactionalCapabilities } from "@/transactional/hooks/use-capabilities";

/**
 * Settings (2.7 demo): sending, limits, tracking and the log, who gets what,
 * and test addresses once the backend serves them (draft T6). SMTP details
 * are on Triggers, under "From your app".
 */
export function SettingsTab() {
  const capabilities = useTransactionalCapabilities();
  return (
    <div className="grid gap-4 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <SendingCard />
        <TrackingCard />
      </div>
      <div className="flex flex-col gap-4">
        <LimitsCard />
        <RecipientsCard />
        {capabilities.simulator === "available" ? <TestAddressesCard /> : null}
      </div>
    </div>
  );
}
