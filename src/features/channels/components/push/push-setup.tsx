"use client";

import { NumberedSteps } from "@/components/common/numbered-steps";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

import { StepFlow } from "../setup/step-flow";
import { SETUP_GUIDES } from "@/channels/data/setup-guides";
import type { ReadinessInputs } from "@/channels/utils/readiness";
import { mobilePushFlow, webPushFlow } from "@/channels/utils/setup-flow";
import { InAppIntegration, PushCredentialsCard } from "@/settings/client";

/**
 * In-app push is one channel with two installs, because both reach the same
 * people by the same mechanism. Web needs the SDK on your dApp and a wallet it
 * has seen; mobile needs a store credential, because there the OS delivers.
 * Either one being live is enough for the channel to send.
 */
export function PushSetup({ inputs }: { inputs: ReadinessInputs }) {
  const web = webPushFlow(inputs.webPush);
  const webLive = web.every((s) => s.done);
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="push-web" className="flex flex-col gap-4">
        <Frame spacing="default">
          <FrameHeader>
            <FrameTitle>
              <h3 id="push-web">Web</h3>
            </FrameTitle>
          </FrameHeader>
          <FramePanel>
            <StepFlow steps={web} label="Web push setup" />
          </FramePanel>
          {webLive ? null : (
            <FramePanel className="flex flex-col gap-4">
              <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                Add the snippet to your dApp and identify the wallet when one
                connects. In-app push stays blocked until we see both: a
                campaign sent to wallets no SDK asks about is delivered to
                nobody.
              </p>
              <NumberedSteps steps={SETUP_GUIDES.push.steps} />
            </FramePanel>
          )}
        </Frame>
        <InAppIntegration />
      </section>

      <section aria-labelledby="push-mobile" className="flex flex-col gap-4">
        <Frame spacing="default">
          <FrameHeader className="gap-0.5">
            <FrameTitle>
              <h3 id="push-mobile">Mobile</h3>
            </FrameTitle>
            <FrameDescription className="max-w-2xl text-xs">
              A separate SDK and store credentials. The OS delivers these, so it
              sets the rules. One credential is enough to ship that platform.
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <StepFlow
              steps={mobilePushFlow(inputs.mobilePush)}
              label="Mobile push setup"
            />
          </FramePanel>
        </Frame>
        <PushCredentialsCard />
      </section>
    </div>
  );
}
