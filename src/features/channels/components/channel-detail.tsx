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
import { ChannelFacts } from "./channel-facts";
import { ChannelMark } from "./channel-mark";
import { ChannelStatusBadge } from "./channel-status-badge";
import { SenderDomains } from "./email/sender-domains";
import { PushSetup } from "./push/push-setup";
import { HandoffButton } from "./setup/handoff-button";
import { StepFlow } from "./setup/step-flow";
import { ChannelConnect } from "./social/channel-connect";

export interface ChannelDetailProps {
  channel: ChannelReadiness;
  inputs: ReadinessInputs;
  onBack: () => void;
}

/**
 * One channel's setup, start to live. Every channel opens the same way: a
 * header with what it is, whether it can send and a way to hand it to someone
 * else, then a three-node progress line. Below, the steps on the left (what is
 * blocking, then the setup itself) and the channel's details on the right,
 * stacking under the steps on narrower screens. Only the steps differ: DNS
 * records for email, an SDK for push, a credential the platform accepts for
 * the social channels.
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

      {/* The action drops under the title on a phone rather than squeezing it. */}
      <header className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center">
          <ChannelMark channel={channel.id} className="size-14 rounded-xl" />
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
          </div>
        </div>
        {connected ? null : <HandoffButton channel={channel.id} />}
      </header>

      {flow ? (
        <Frame spacing="default">
          <FramePanel>
            <StepFlow steps={flow} label={`${channel.label} setup`} />
          </FramePanel>
        </Frame>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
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
        <ChannelFacts channel={channel} />
      </div>
    </div>
  );
}
