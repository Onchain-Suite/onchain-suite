import { Alert02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { NumberedSteps } from "@/components/common/numbered-steps";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

import { SETUP_GUIDES } from "@/channels/data/setup-guides";
import type { ChannelId } from "@/channels/types/channel";

/**
 * What to do to turn a channel on, in order, with the thing people get wrong
 * said up front. The same steps are what gets handed to someone else.
 */
export function SetupGuide({ channel }: { channel: ChannelId }) {
  const guide = SETUP_GUIDES[channel];
  return (
    <Frame spacing="default" aria-label="What to do">
      <FrameHeader className="flex-row items-center justify-between gap-3">
        <FrameTitle>
          <h3>What to do</h3>
        </FrameTitle>
        <Badge variant="outline" radius="full">
          About {guide.minutes} min
        </Badge>
      </FrameHeader>
      <FramePanel>
        <NumberedSteps steps={guide.steps} />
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
