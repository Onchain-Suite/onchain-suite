"use client";

import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Badge } from "@/components/ui/badge";

import { cn } from "@/lib/utils";

import { FreshChip, SourceMark } from "./source-visuals";
import { LANE_LABEL } from "@/integrations/data/sources";
import type { DataSource, SourceStatus } from "@/integrations/types/sources";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");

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
  const soon = effective === "soon";
  const connected = effective === "connected";

  return (
    <button
      type="button"
      onClick={() => onOpen(source)}
      className={cn(
        "flex h-full flex-col gap-2 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-border/80 hover:bg-muted/30",
        soon && "opacity-70"
      )}
    >
      <div className="flex items-start gap-3">
        <SourceMark source={source} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-sm font-medium text-foreground">
            <span className="truncate">{source.name}</span>
            {connected ? (
              <CheckCircleIcon
                aria-hidden="true"
                className="size-3.5 shrink-0 text-success"
              />
            ) : null}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            By {source.by ?? "OnchainSuite"}
          </span>
        </span>
        {soon ? (
          <Badge variant="outline" className="shrink-0 text-muted-foreground">
            Soon
          </Badge>
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">{source.gives}</p>

      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <FreshChip freshness={source.freshness} />
        <span className="text-[11px] text-muted-foreground">
          {LANE_LABEL[source.lane]}
        </span>
      </div>
    </button>
  );
}
