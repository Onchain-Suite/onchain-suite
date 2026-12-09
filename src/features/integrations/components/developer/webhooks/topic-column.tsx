"use client";

import { memo, useMemo } from "react";

import { FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";

import { cn } from "@/lib/utils";

import { Port } from "../board/board-canvas";
import { TOPIC_DESCRIPTIONS } from "@/integrations/data/webhook-topics";
import { topicPort } from "@/integrations/utils/board";
import { groupTopics } from "@/integrations/utils/developer";

export interface TopicColumnProps {
  topics: string[];
  /** Endpoints subscribed to each topic. */
  counts: Map<string, number>;
  /** Topics of the endpoint being pointed at, drawn forward. */
  lit: ReadonlySet<string>;
  onHover: (topic: string | null) => void;
}

/**
 * The left of the Webhooks board: every topic OnchainSuite can send, grouped,
 * with a port on each subscribed one for its connectors to leave from.
 */
export const TopicColumn = memo(function TopicColumn({
  topics,
  counts,
  lit,
  onHover,
}: TopicColumnProps) {
  const groups = useMemo(() => groupTopics(topics), [topics]);
  return (
    <FramePanel fit className="self-start overflow-visible p-0">
      <FrameHeader className="gap-0.5 border-b border-border">
        <FrameTitle className="tracking-tight">Events</FrameTitle>
        <p className="text-xs text-muted-foreground">
          What OnchainSuite sends as it happens
        </p>
      </FrameHeader>
      <div className="flex flex-col gap-3 p-2">
        {groups.map((g) => (
          <section
            key={g.group}
            aria-label={g.group}
            className="flex flex-col gap-0.5"
          >
            <h4 className="px-2 text-xs font-medium text-muted-foreground">
              {g.group}
            </h4>
            <ul className="flex flex-col">
              {g.topics.map((t) => {
                const count = counts.get(t.id) ?? 0;
                return (
                  <li
                    key={t.id}
                    title={t.desc ?? undefined}
                    onMouseEnter={() => onHover(count > 0 ? t.id : null)}
                    onMouseLeave={() => onHover(null)}
                    className={cn(
                      "relative flex items-center justify-between gap-2 rounded-md px-2 py-1.5 transition-colors",
                      lit.has(t.id) ? "bg-muted" : "hover:bg-muted/60"
                    )}
                  >
                    <code
                      className={cn(
                        "min-w-0 truncate font-mono text-xs",
                        count > 0 ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {t.id}
                    </code>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {count > 0 ? `${count}` : ""}
                      <span className="sr-only">
                        {count === 1 ? " endpoint" : " endpoints"}
                        {TOPIC_DESCRIPTIONS[t.id]
                          ? `: ${TOPIC_DESCRIPTIONS[t.id]}`
                          : ""}
                      </span>
                    </span>
                    {count > 0 ? (
                      <Port id={topicPort(t.id)} side="out" tone="primary" />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </FramePanel>
  );
});
