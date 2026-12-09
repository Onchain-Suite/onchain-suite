import { Alert02Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";

import { Icon } from "@/components/common";
import {
  Frame,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

import { CHANNEL_META } from "../data/channels";
import { SETUP_GUIDES } from "../data/setup-guides";
import type { ChannelReadiness } from "../types/channel";
import { KIND_LABEL } from "../utils/channel-groups";

/** "whoever manages your DNS" -> "Whoever manages your DNS", for a fact row. */
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The channel at a glance, beside its setup (whether it can send is the badge
 * in the header, so it is not said twice here): who it reaches, how it sends, who can set it up and how long that takes, and the
 * thing people get wrong.
 */
export function ChannelFacts({ channel }: { channel: ChannelReadiness }) {
  const meta = CHANNEL_META[channel.id];
  const guide = SETUP_GUIDES[channel.id];
  return (
    <Frame spacing="sm" aria-label={`${channel.label} details`}>
      <FrameHeader>
        <FrameTitle>Details</FrameTitle>
      </FrameHeader>
      <FramePanel>
        <dl className="flex flex-col gap-4">
          <Fact label="Reaches">{meta.reaches}</Fact>
          <Fact label="Sends as">{KIND_LABEL[meta.kind]}</Fact>
          <Fact label="Set up by">{sentence(guide.who)}</Fact>
          <Fact label="Takes">About {guide.minutes} min</Fact>
        </dl>
      </FramePanel>
      <FrameFooter className="flex-row items-start gap-2 text-xs leading-5 text-muted-foreground">
        <Icon
          icon={Alert02Icon}
          className="mt-0.5 size-3.5 shrink-0 text-warning"
        />
        <span>{guide.gotcha}</span>
      </FrameFooter>
    </Frame>
  );
}

interface FactProps {
  label: string;
  children: ReactNode;
}

function Fact({ label, children }: FactProps) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}
