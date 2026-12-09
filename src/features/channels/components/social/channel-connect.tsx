"use client";

import type { ReactNode } from "react";

import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

import { SetupGuide } from "../setup/setup-guide";
import { ConsentImportCard } from "./consent-import-card";
import { DiscordImport } from "./discord-import";
import { SmsManagedSetup } from "./sms-managed-setup";
import { SmsOptInCard } from "./sms-optin-card";
import { SmsUsRegistration } from "./sms-us-registration";
import { SmsUsageCard } from "./sms-usage-card";
import { SmsWebhook } from "./sms-webhook";
import { TelegramActivate } from "./telegram-activate";
import { WhatsAppEmbeddedSignup } from "./whatsapp-embedded-signup";
import { WhatsAppOptInCard } from "./whatsapp-optin-card";
import { WhatsAppWebhook } from "./whatsapp-webhook";
import { CHANNEL_META } from "@/channels/data/channels";
import type { SocialChannelId } from "@/channels/types/channel";
import { CONNECTORS } from "@/integrations";
import { ConnectorPanel, useConnection } from "@/integrations/client";

const KIND_NOTE: Record<"dm" | "post", string> = {
  dm: "A per-recipient direct message: it needs the recipient's handle or number and their opt-in, and its own template rules.",
  post: "A broadcast channel: you post once to an audience rather than messaging people one by one, so its analytics are posts, reactions and replies.",
};

/** Each part of a channel's after-connect steps, divided like one panel's rows. */
const PARTS =
  "flex flex-col gap-6 [&>*+*]:border-t [&>*+*]:border-border [&>*+*]:pt-6";

/** After connecting, the one more step some channels need before they send. */
const NEXT_STEP: Partial<Record<SocialChannelId, ReactNode>> = {
  telegram: <TelegramActivate />,
  discord: <DiscordImport />,
  whatsapp: (
    <div className={PARTS}>
      <WhatsAppWebhook />
      <WhatsAppOptInCard />
      <ConsentImportCard channel="whatsapp" />
    </div>
  ),
  sms: (
    <div className={PARTS}>
      <SmsUsRegistration />
      <SmsUsageCard />
      <SmsWebhook />
      <SmsOptInCard />
      <ConsentImportCard channel="sms" />
    </div>
  ),
};

/** Before connecting: another way to get connected than pasting credentials. */
const ALTERNATIVE: Partial<Record<SocialChannelId, ReactNode>> = {
  sms: <SmsManagedSetup />,
  whatsapp: <WhatsAppEmbeddedSignup />,
};

export interface ChannelConnectProps {
  channel: SocialChannelId;
  /** The platform has accepted the credential: the steps are behind them. */
  connected?: boolean;
}

/**
 * Connect a social channel with your own account (bot, business number,
 * signer or token). The server verifies it with the platform before saving;
 * secrets are never shown again.
 */
export function ChannelConnect({
  channel,
  connected = false,
}: ChannelConnectProps) {
  const meta = CHANNEL_META[channel];
  const def = CONNECTORS.get(channel);
  const next = NEXT_STEP[channel];
  // Once a credential is saved the panel is a frame of its own (status, then
  // what comes next); before that it is a bare form, so it takes ours.
  const { connection } = useConnection(def ? channel : null);
  const panel = def ? (
    <ConnectorPanel def={def}>{next ? () => next : undefined}</ConnectorPanel>
  ) : null;
  const title = `Your ${meta.label} account`;
  const note = meta.kind === "dm" ? KIND_NOTE.dm : KIND_NOTE.post;

  return (
    <div className="flex flex-col gap-6">
      {connected ? null : <SetupGuide channel={channel} />}
      {ALTERNATIVE[channel] ?? null}
      {panel ? (
        connection ? (
          <section aria-label={title} className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <p className="text-xs text-muted-foreground">{note}</p>
            </div>
            {panel}
          </section>
        ) : (
          <Frame spacing="default" aria-label={title}>
            <FrameHeader className="gap-0.5">
              <FrameTitle>
                <h3>{title}</h3>
              </FrameTitle>
              <FrameDescription className="text-xs">{note}</FrameDescription>
            </FrameHeader>
            <FramePanel>{panel}</FramePanel>
          </Frame>
        )
      ) : (
        <p className="text-sm leading-6 text-muted-foreground">{note}</p>
      )}
    </div>
  );
}
