"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { useCallback, useMemo, useState } from "react";

import { Icon } from "@/components/common";
import { FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

import { BoardCanvas } from "../board/board-canvas";
import { ApiHub } from "./api-hub";
import { KeyNode } from "./key-node";
import { ResourceColumn } from "./resource-column";
import type { DeveloperKey } from "@/integrations/contracts";
import { API_ENDPOINTS } from "@/integrations/data/api-reference";
import {
  apiEdges,
  reachableGroups,
  resourceGroups,
} from "@/integrations/utils/board";

const GROUPS = resourceGroups(API_ENDPOINTS);

export interface ApiBoardProps {
  keys: DeveloperKey[];
  /** When the keys were read: "in use" is measured from here. */
  readAt: number;
  canCreate: boolean;
  selectedGroup: string | null;
  onCreate: () => void;
  onRoll: (key: DeveloperKey) => void;
  onRevoke: (key: DeveloperKey) => void;
  onSelectGroup: (group: string) => void;
}

/**
 * The API board: the workspace's keys on the left, the API in the middle,
 * and what a call can reach on the right. Pointing at a key lights the
 * groups its scope can call and fades the rest; a key that called in the last
 * quarter hour draws its line in the accent colour.
 */
export function ApiBoard({
  keys,
  readAt,
  canCreate,
  selectedGroup,
  onCreate,
  onRoll,
  onRevoke,
  onSelectGroup,
}: ApiBoardProps) {
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const now = readAt;
  const edges = useMemo(() => apiEdges(keys, GROUPS, now), [keys, now]);

  const hovered = keys.find((k) => k.id === hoverKey) ?? null;
  const reach = useMemo(
    () => (hovered ? reachableGroups(hovered.scope, GROUPS) : null),
    [hovered]
  );
  const highlight = useMemo(() => {
    if (!hovered || !reach) return undefined;
    const ids = new Set<string>([`${hovered.id}->hub`]);
    for (const g of reach) ids.add(`hub->${g}`);
    return ids;
  }, [hovered, reach]);

  const onHover = useCallback((id: string | null) => setHoverKey(id), []);

  return (
    <BoardCanvas
      label="API board"
      edges={edges}
      highlight={highlight}
      columnsClassName="md:grid-cols-[minmax(240px,300px)_minmax(260px,1fr)_minmax(220px,280px)] md:items-center"
    >
      <div className="flex flex-col gap-3">
        {keys.length === 0 ? (
          <FramePanel
            fit
            className="flex flex-col items-start gap-3 border-dashed"
          >
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                No keys yet
              </p>
              <p className="text-xs text-muted-foreground">
                Create one to call the API from your server.
              </p>
            </div>
            <Button size="sm" disabled={!canCreate} onClick={onCreate}>
              <Icon icon={PlusSignIcon} className="size-4" />
              Create key
            </Button>
          </FramePanel>
        ) : (
          keys.map((k) => (
            <KeyNode
              key={k.id}
              keyRow={k}
              now={now}
              lit={hoverKey === k.id}
              onRoll={onRoll}
              onRevoke={onRevoke}
              onHover={onHover}
            />
          ))
        )}
      </div>
      <ApiHub />
      <ResourceColumn
        groups={GROUPS}
        reach={reach}
        selected={selectedGroup}
        onSelect={onSelectGroup}
      />
    </BoardCanvas>
  );
}
