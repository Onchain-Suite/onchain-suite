"use client";

import { Badge, type BadgeProps } from "@/components/reui/badge";

import { CatalogCard } from "../directory/catalog-card";
import { FreshChip, SourceMark } from "./source-visuals";
import { LANE_LABEL } from "@/integrations/data/sources";
import type { DataSource, SourceStatus } from "@/integrations/types/sources";

interface StatusBadge {
  label: string;
  variant: BadgeProps["variant"];
}

const STATUS: Record<SourceStatus, StatusBadge> = {
  connected: { label: "Connected", variant: "success-light" },
  available: { label: "Not set up", variant: "outline" },
  soon: { label: "Soon", variant: "outline" },
};

export interface SourceCardProps {
  source: DataSource;
  status?: SourceStatus;
  onOpen: (source: DataSource) => void;
}

/** One connector in the directory grid. Names who maintains it, because a
 *  connector we own and one the vendor owns fail on different timescales.
 *  `status` overrides the catalog value for connectors whose state is live
 *  (e.g. "Your contracts"); it falls back to the catalog status. */
export function SourceCard({ source, status, onOpen }: SourceCardProps) {
  const effective = status ?? source.status;
  const badge = STATUS[effective];

  return (
    <CatalogCard
      mark={<SourceMark source={source} variant="tile" />}
      status={<Badge variant={badge.variant}>{badge.label}</Badge>}
      title={source.name}
      subtitle={`By ${source.by ?? "OnchainSuite"}`}
      description={source.gives}
      dimmed={effective === "soon"}
      onOpen={() => onOpen(source)}
      footer={
        <>
          <FreshChip freshness={source.freshness} />
          <Badge variant="outline">{LANE_LABEL[source.lane]}</Badge>
        </>
      }
    />
  );
}
