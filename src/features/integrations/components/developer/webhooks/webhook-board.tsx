"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { useCallback, useMemo, useState } from "react";

import { Icon } from "@/components/common";
import { Badge } from "@/components/reui/badge";
import { FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

import { BoardCanvas } from "../board/board-canvas";
import { EndpointNode } from "./endpoint-node";
import { TopicColumn } from "./topic-column";
import type { WebhookEndpoint, WebhookStats } from "@/integrations/contracts";
import {
  boardTopics,
  statsById,
  subscriberCounts,
  webhookEdgeId,
  webhookEdges,
} from "@/integrations/utils/board";

export interface WebhookBoardProps {
  hooks: WebhookEndpoint[];
  catalog: string[];
  stats: WebhookStats | undefined;
  /** The health figures were read (not loading, not failed). */
  measured: boolean;
  windowHours: number;
  canAdd: boolean;
  onAdd: () => void;
  onOpen: (id: string) => void;
}

const NONE: ReadonlySet<string> = new Set();

/**
 * The Webhooks board: topics on the left, endpoints on the right, and a line
 * for every subscription between them, coloured by the endpoint's health.
 * Pointing at a topic lights the endpoints that hear it; pointing at an
 * endpoint lights its topics.
 */
export function WebhookBoard({
  hooks,
  catalog,
  stats,
  measured,
  windowHours,
  canAdd,
  onAdd,
  onOpen,
}: WebhookBoardProps) {
  const [hoverTopic, setHoverTopic] = useState<string | null>(null);
  const [hoverHook, setHoverHook] = useState<string | null>(null);

  const topics = useMemo(() => boardTopics(catalog, hooks), [catalog, hooks]);
  const counts = useMemo(() => subscriberCounts(hooks), [hooks]);
  const edges = useMemo(() => webhookEdges(hooks), [hooks]);
  const byId = useMemo(() => statsById(stats?.endpoints), [stats]);

  const highlight = useMemo(() => {
    if (hoverTopic) {
      return new Set(
        hooks
          .filter((h) => h.events.includes(hoverTopic))
          .map((h) => webhookEdgeId(hoverTopic, h.id))
      );
    }
    if (hoverHook) {
      const hook = hooks.find((h) => h.id === hoverHook);
      return new Set(
        (hook?.events ?? []).map((t) => webhookEdgeId(t, hoverHook))
      );
    }
    return NONE;
  }, [hooks, hoverTopic, hoverHook]);

  const litTopics = useMemo(() => {
    if (!hoverHook) return NONE;
    return new Set(hooks.find((h) => h.id === hoverHook)?.events ?? []);
  }, [hooks, hoverHook]);

  const onHoverTopic = useCallback((t: string | null) => setHoverTopic(t), []);
  const onHoverHook = useCallback((id: string | null) => setHoverHook(id), []);

  return (
    <BoardCanvas
      label="Webhooks board"
      edges={edges}
      highlight={highlight}
      columnsClassName="md:grid-cols-[minmax(220px,280px)_minmax(96px,1fr)_minmax(300px,380px)] md:items-start"
    >
      <TopicColumn
        topics={topics}
        counts={counts}
        lit={litTopics}
        onHover={onHoverTopic}
      />

      <div className="hidden self-center justify-self-center md:flex">
        <Badge variant="outline" radius="full" size="lg" className="bg-card">
          Signed, retried for a day
        </Badge>
      </div>

      <div className="flex flex-col gap-3">
        {hooks.length === 0 ? (
          <FramePanel
            fit
            className="flex flex-col items-start gap-3 border-dashed"
          >
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                No endpoints yet
              </p>
              <p className="text-xs text-muted-foreground">
                Add one to hear about deliveries, new contacts and unsubscribes
                as they happen.
              </p>
            </div>
            <Button size="sm" disabled={!canAdd} onClick={onAdd}>
              <Icon icon={PlusSignIcon} className="size-4" />
              Add endpoint
            </Button>
          </FramePanel>
        ) : (
          hooks.map((hook) => (
            <EndpointNode
              key={hook.id}
              hook={hook}
              stats={byId.get(hook.id)}
              measured={measured}
              windowHours={windowHours}
              lit={hoverTopic !== null && hook.events.includes(hoverTopic)}
              onOpen={onOpen}
              onHover={onHoverHook}
            />
          ))
        )}
      </div>
    </BoardCanvas>
  );
}
