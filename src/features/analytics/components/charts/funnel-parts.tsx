import { Layer, Rectangle } from "recharts";

import { formatCount, formatRatioAsPercent } from "@/utils/number-format";

export interface FunnelNodeData {
  name: string;
  value: number;
  lost?: boolean;
}

interface FunnelNodeProps {
  x: number;
  y: number;
  width: number;
  height: number;
  payload: FunnelNodeData;
}

/** The first step's count: what every share is a share of. */
export const shareOf = (value: number, total: number): string =>
  total > 0 ? formatRatioAsPercent(value / total) : "-";

/** A step as a slim bar, its name and count (with share of the first step) beside it. */
export function renderFunnelNode(total: number) {
  return function FunnelNode({
    x,
    y,
    width,
    height,
    payload,
  }: FunnelNodeProps) {
    const lost = payload.lost === true;
    return (
      <Layer>
        <Rectangle
          x={x}
          y={y}
          width={width}
          height={Math.max(height, 2)}
          fill={lost ? "var(--color-lost)" : "var(--color-kept)"}
          radius={2}
        />
        <text
          x={x + width + 8}
          y={y + height / 2 - 3}
          fontSize={12}
          fontWeight={500}
          className="fill-foreground"
        >
          {payload.name}
        </text>
        <text
          x={x + width + 8}
          y={y + height / 2 + 12}
          fontSize={11}
          className="fill-muted-foreground"
        >
          {formatCount(payload.value)} · {shareOf(payload.value, total)}
        </text>
      </Layer>
    );
  };
}

interface FunnelLinkProps {
  sourceX: number;
  targetX: number;
  sourceY: number;
  targetY: number;
  sourceControlX: number;
  targetControlX: number;
  linkWidth: number;
  index: number;
}

/** A flow that fades from the colour of its source to the colour of its target. */
export function renderFunnelLink(
  nodes: FunnelNodeData[],
  links: FunnelLinkRef[],
  uid: string
) {
  return function FunnelLink({
    sourceX,
    targetX,
    sourceY,
    targetY,
    sourceControlX,
    targetControlX,
    linkWidth,
    index,
  }: FunnelLinkProps) {
    const link = links[index];
    const kind = (i: number | undefined) =>
      i !== undefined && nodes[i]?.lost ? "lost" : "kept";
    const id = `${uid}-link-${index}`;
    return (
      <g className="opacity-40 transition-opacity hover:opacity-70 motion-reduce:transition-none">
        <defs>
          <linearGradient
            id={id}
            gradientUnits="userSpaceOnUse"
            x1={sourceX}
            x2={targetX}
            y1={0}
            y2={0}
          >
            <stop
              offset="0%"
              stopColor={`var(--color-${kind(link?.source)})`}
            />
            <stop
              offset="100%"
              stopColor={`var(--color-${kind(link?.target)})`}
            />
          </linearGradient>
        </defs>
        <path
          d={`M${sourceX},${sourceY} C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={Math.max(linkWidth, 1)}
        />
      </g>
    );
  };
}

export interface FunnelLinkRef {
  source: number;
  target: number;
}

interface TooltipEntry {
  payload?: {
    name?: string;
    value?: number;
    source?: { name: string };
    target?: { name: string };
  };
}

interface FunnelTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  total: number;
}

/** Hover readout in the app's popover style: the step or the flow, and its share. */
export function FunnelTooltip({ active, payload, total }: FunnelTooltipProps) {
  const item = payload?.[0]?.payload;
  if (!active || !item || typeof item.value !== "number") return null;
  const title =
    item.source && item.target
      ? `${item.source.name} to ${item.target.name}`
      : (item.name ?? "");
  return (
    <div className="bg-popover text-popover-foreground border-border/50 grid min-w-36 gap-1 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <div className="font-medium">{title}</div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">
          {shareOf(item.value, total)} of reached
        </span>
        <span className="font-mono font-medium tabular-nums">
          {formatCount(item.value)}
        </span>
      </div>
    </div>
  );
}
