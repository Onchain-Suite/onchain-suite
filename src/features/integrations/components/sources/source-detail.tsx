"use client";

import { ArrowLeft01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";

import { Icon } from "@/components/common";
import { NumberedSteps } from "@/components/common/numbered-steps";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

import { SourceFacts } from "./source-facts";
import { FRESH_ICON, SourceMark } from "./source-visuals";
import { WalletKitSnippets } from "./wallet-kit-snippets";
import { FRESHNESS } from "@/integrations/data/sources";
import { WALLET_KIT_SOURCE_ID } from "@/integrations/data/wallet-kits";
import type { DataSource, SourceStatus } from "@/integrations/types/sources";
import { canManageSource } from "@/integrations/utils/sources";

export interface SourceDetailProps {
  source: DataSource;
  status?: SourceStatus;
  onBack: () => void;
  onConnect: (source: DataSource) => void;
}

/**
 * One source's page: who it is and whether it is connected, its facts in a
 * rail, and the write-up (what it is, how it works, what it can trigger, what
 * to do at your end) as panels in one frame.
 */
export function SourceDetail({
  source,
  status,
  onBack,
  onConnect,
}: SourceDetailProps) {
  const effective = status ?? source.status;

  return (
    <div className="flex flex-col gap-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="self-start text-muted-foreground"
      >
        <Icon icon={ArrowLeft01Icon} />
        Sources
      </Button>

      {/* The action drops under the title on a phone rather than squeezing it. */}
      <header className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center">
          <SourceMark
            source={source}
            className="size-14 shrink-0 rounded-xl text-lg"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                {source.name}
              </h2>
              {effective === "connected" ? (
                <Badge variant="success-light" radius="full">
                  Connected
                </Badge>
              ) : effective === "soon" ? (
                <Badge variant="outline" radius="full">
                  Not available yet
                </Badge>
              ) : null}
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {source.gives}
            </p>
          </div>
        </div>
        {effective === "connected" ? (
          canManageSource(source.id) ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onConnect(source)}
            >
              Manage
            </Button>
          ) : null
        ) : effective === "soon" ? null : (
          <Button size="sm" onClick={() => onConnect(source)}>
            <Icon icon={PlusSignIcon} />
            Connect
          </Button>
        )}
      </header>

      <div className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)] md:items-start">
        <SourceFacts source={source} />

        <Frame spacing="default">
          <Section title="Overview">
            <p className="text-sm leading-relaxed text-foreground">
              {source.about ?? source.gives}
            </p>
          </Section>

          {source.how ? (
            <Section title="How it works">
              <NumberedSteps steps={source.how} />
            </Section>
          ) : null}

          <Section title="What it can trigger">
            <p className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
              <Icon
                icon={FRESH_ICON[source.freshness]}
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              {FRESHNESS[source.freshness].can}
            </p>
          </Section>

          {source.configure ? (
            <Section title="Configure">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {source.configure}
              </p>
            </Section>
          ) : null}

          {source.id === WALLET_KIT_SOURCE_ID ? (
            <Section title="Works with your wallet kit">
              <WalletKitSnippets />
            </Section>
          ) : null}
        </Frame>
      </div>
    </div>
  );
}

interface SectionProps {
  title: string;
  children: ReactNode;
}

function Section({ title, children }: SectionProps) {
  return (
    <>
      <FrameHeader>
        <FrameTitle>
          <h3>{title}</h3>
        </FrameTitle>
      </FrameHeader>
      <FramePanel>{children}</FramePanel>
    </>
  );
}
