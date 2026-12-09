"use client";

import { Alert02Icon, ArrowLeft01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

import { CHANNEL_META } from "../data/channels";
import type { ChannelReadiness } from "../types/channel";
import type { ReadinessInputs } from "../utils/readiness";
import { emailFlow, type FlowStep, socialFlow } from "../utils/setup-flow";
import { ChannelMark } from "./channel-mark";
import { ChannelStatusBadge } from "./channel-status-badge";
import { SenderDomains } from "./email/sender-domains";
import { PushSetup } from "./push/push-setup";
import { HandoffInline } from "./setup/handoff-inline";
import { StepFlow } from "./setup/step-flow";
import { ChannelConnect } from "./social/channel-connect";

export interface ChannelDetailProps {
  channel: ChannelReadiness;
  inputs: ReadinessInputs;
  onBack: () => void;
}

/**
 * One channel's setup, start to live. Every channel opens the same way: what
 * it is and whether it can send, a way to hand it to someone else, what is
 * blocking it, then a three-node progress line and the steps themselves. Only
 * the steps differ: DNS records for email, an SDK for push, a credential the
 * platform accepts for the social channels.
 */
export function ChannelDetail({ channel, inputs, onBack }: ChannelDetailProps) {
  const meta = CHANNEL_META[channel.id];
  const connected = channel.status === "connected";
  // Push words two flows of its own (web and mobile), inside its setup.
  const flow: readonly FlowStep[] | null =
    channel.id === "email"
      ? emailFlow(inputs.domainStatuses)
      : channel.id === "push"
        ? null
        : socialFlow(channel.id, inputs.social?.[channel.id]);

  return (
    <div className="flex flex-col gap-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="self-start text-muted-foreground"
      >
        <Icon icon={ArrowLeft01Icon} />
        Channels
      </Button>

      <Frame spacing="default" stacked>
        <FramePanel>
          <header className="flex flex-wrap items-start gap-4">
            <ChannelMark channel={channel.id} className="size-12 rounded-xl" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {channel.label}
                </h2>
                <ChannelStatusBadge status={channel.status} />
              </div>
              {/* The setup line says what is missing, so it goes once nothing is. */}
              <p className="max-w-2xl text-sm text-muted-foreground">
                {connected ? meta.reaches : meta.setup}
              </p>
              {connected ? null : <HandoffInline channel={channel.id} />}
            </div>
          </header>
        </FramePanel>
        {flow ? (
          <FramePanel>
            <StepFlow steps={flow} label={`${channel.label} setup`} />
          </FramePanel>
        ) : null}
      </Frame>

      {/* Email's panel counts its own records, so a banner would say it twice. */}
      {channel.blocker && channel.id !== "email" ? (
        <Alert variant="warning">
          <Icon icon={Alert02Icon} />
          <AlertDescription className="text-foreground">
            {channel.blocker}
          </AlertDescription>
        </Alert>
      ) : null}

      {channel.id === "email" ? (
        <SenderDomains />
      ) : channel.id === "push" ? (
        <PushSetup inputs={inputs} />
      ) : (
        <ChannelConnect channel={channel.id} connected={connected} />
      )}
    </div>
  );
}
