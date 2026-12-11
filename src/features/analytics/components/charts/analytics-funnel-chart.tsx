"use client";

import { useId, useMemo } from "react";
import { Sankey } from "recharts";

import { ChartContainer, ChartTooltip } from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import {
  FunnelTooltip,
  renderFunnelLink,
  renderFunnelNode,
} from "./funnel-parts";
import type { FunnelStep } from "@/analytics/utils/funnel";
import { funnelSankey } from "@/analytics/utils/funnel";

const CONFIG = {
  kept: { label: "Continued", color: "var(--chart-2)" },
  lost: { label: "Lost", color: "var(--destructive)" },
};

export interface AnalyticsFunnelChartProps {
  steps: FunnelStep[];
  className?: string;
}

/** Each step of a funnel, with the people lost after each one peeling away. */
export function AnalyticsFunnelChart({
  steps,
  className,
}: AnalyticsFunnelChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const data = useMemo(() => funnelSankey(steps), [steps]);
  const total = data.nodes[0]?.value ?? 0;
  const node = useMemo(() => renderFunnelNode(total), [total]);
  const link = useMemo(
    () => renderFunnelLink(data.nodes, data.links, uid),
    [data, uid]
  );
  return (
    <ChartContainer
      config={CONFIG}
      className={cn("aspect-auto h-[240px] w-full", className)}
    >
      <Sankey
        data={data}
        nodePadding={18}
        nodeWidth={10}
        linkCurvature={0.55}
        margin={{ left: 4, right: 130, top: 8, bottom: 8 }}
        node={node}
        link={link}
      >
        <ChartTooltip
          cursor={false}
          isAnimationActive={false}
          content={<FunnelTooltip total={total} />}
        />
      </Sankey>
    </ChartContainer>
  );
}
