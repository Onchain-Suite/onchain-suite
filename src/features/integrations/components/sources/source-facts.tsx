import type { ReactNode } from "react";

import { Icon } from "@/components/common";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

import { FreshBadge, KIND_ICON } from "./source-visuals";
import { LANE_LABEL, SOURCE_KINDS } from "@/integrations/data/sources";
import type { DataSource } from "@/integrations/types/sources";

/**
 * The source at a glance, beside its write-up: what kind it is, who maintains
 * the integration, how fresh its data is and what it adds to a contact.
 */
export function SourceFacts({ source }: { source: DataSource }) {
  const kind = SOURCE_KINDS.find((k) => k.id === source.kind);
  return (
    <Frame spacing="sm" aria-label="Source details">
      <FrameHeader>
        <FrameTitle>Details</FrameTitle>
      </FrameHeader>
      <FramePanel>
        <dl className="flex flex-col gap-4">
          <Fact label="Category">
            {kind ? (
              <span className="inline-flex items-center gap-1.5">
                <Icon
                  icon={KIND_ICON[kind.icon]}
                  className="size-4 text-muted-foreground"
                />
                {kind.label}
              </span>
            ) : (
              "-"
            )}
          </Fact>
          <Fact label="Built by">{source.by ?? "OnchainSuite"}</Fact>
          <Fact label="Data arrives">
            <FreshBadge freshness={source.freshness} />
          </Fact>
          <Fact label="Contributes">
            <Badge variant="outline" radius="full">
              {LANE_LABEL[source.lane]}
            </Badge>
          </Fact>
        </dl>
      </FramePanel>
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
