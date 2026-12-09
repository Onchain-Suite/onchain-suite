import { NumberedSteps } from "@/components/common/numbered-steps";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

import { SETUP_GUIDES } from "@/channels/data/setup-guides";
import type { ChannelId } from "@/channels/types/channel";

/**
 * What to do to turn a channel on, in order. The same steps are what gets
 * handed to someone else. How long it takes and the thing people get wrong sit
 * in the channel's details rail (ChannelFacts), which every channel has, so
 * each is said once.
 */
export function SetupGuide({ channel }: { channel: ChannelId }) {
  const guide = SETUP_GUIDES[channel];
  return (
    <Frame spacing="default" aria-label="What to do">
      <FrameHeader>
        <FrameTitle>
          <h3>What to do</h3>
        </FrameTitle>
      </FrameHeader>
      <FramePanel>
        <NumberedSteps steps={guide.steps} />
      </FramePanel>
    </Frame>
  );
}
