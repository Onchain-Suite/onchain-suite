"use client";

import { memo } from "react";

import { FramePanel } from "@/components/reui/frame";

import { formatRelativeTime } from "@/lib/date";
import { cn } from "@/lib/utils";

import { Port } from "../board/board-canvas";
import { HealthBadge } from "../board/health-badge";
import type {
  WebhookEndpoint,
  WebhookEndpointStats,
} from "@/integrations/contracts";
import { type EdgeTone, endpointPort } from "@/integrations/utils/board";
import {
  formatLatency,
  formatRate,
  splitUrl,
} from "@/integrations/utils/board-format";
import { type HealthTone, webhookHealth } from "@/integrations/utils/developer";

const EDGE_TONE: Record<HealthTone, EdgeTone> = {
  success: "success",
  warning: "warning",
  error: "error",
  neutral: "muted",
};

interface StatProps {
  label: string;
  value: string;
}

function Stat({ label, value }: StatProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="truncate text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "truncate text-sm font-semibold tabular-nums",
          value === "No data" ? "text-muted-foreground" : "text-foreground"
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function lastDelivery(hook: WebhookEndpoint): string {
  if (!hook.lastDeliveryAt) return "Nothing delivered yet";
  const when = formatRelativeTime(hook.lastDeliveryAt);
  return hook.lastDeliveryStatus === null
    ? `No answer ${when}`
    : `${hook.lastDeliveryStatus} ${when}`;
}

export interface EndpointNodeProps {
  hook: WebhookEndpoint;
  /** Figures over the window; undefined when nothing was attempted. */
  stats: WebhookEndpointStats | undefined;
  /** The figures were read. False while loading or when the read failed. */
  measured: boolean;
  windowHours: number;
  /** Drawn forward: a topic it hears is being pointed at. */
  lit: boolean;
  onOpen: (id: string) => void;
  onHover: (id: string | null) => void;
}

/**
 * One endpoint on the Webhooks board: where it is, how it is doing (health,
 * share delivered, attempts and latency over the window) and when it last
 * heard from us. Opens the endpoint's delivery log.
 */
export const EndpointNode = memo(function EndpointNode({
  hook,
  stats,
  measured,
  windowHours,
  lit,
  onOpen,
  onHover,
}: EndpointNodeProps) {
  const health = webhookHealth(hook);
  const { host, path } = splitUrl(hook.url);
  const n = hook.events.length;
  return (
    <FramePanel
      fit
      className={cn(
        "overflow-visible p-0 transition-colors",
        lit && "border-primary"
      )}
      onMouseEnter={() => onHover(hook.id)}
      onMouseLeave={() => onHover(null)}
    >
      <Port
        id={endpointPort(hook.id)}
        side="in"
        tone={EDGE_TONE[health.tone]}
      />
      <button
        type="button"
        onClick={() => onOpen(hook.id)}
        aria-label={`Open ${hook.url}`}
        className="flex w-full flex-col gap-3 rounded-(--frame-panel-radius) p-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
      >
        <span className="flex items-start justify-between gap-2">
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-semibold tracking-tight text-foreground">
              {host}
            </span>
            <code className="truncate font-mono text-xs text-muted-foreground">
              {path || "/"}
            </code>
          </span>
          <HealthBadge tone={health.tone} dot>
            {health.text}
          </HealthBadge>
        </span>
        <dl className="grid grid-cols-3 gap-2 rounded-md bg-muted/50 px-2.5 py-2">
          <Stat
            label={`Delivered ${windowHours}h`}
            value={formatRate(stats?.successRate ?? null)}
          />
          <Stat
            label="Attempts"
            // Absent from a successful read means none: that one is a real 0.
            value={stats ? String(stats.attempts) : measured ? "0" : "No data"}
          />
          <Stat
            label="Latency"
            value={formatLatency(stats?.avgDurationMs ?? null)}
          />
        </dl>
        <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {n} {n === 1 ? "event" : "events"}
          </span>
          <span className="truncate">{lastDelivery(hook)}</span>
        </span>
      </button>
    </FramePanel>
  );
});
