"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";
import { Badge } from "@/components/reui/badge";
import { FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

import { formatRelativeTime } from "@/lib/date";
import { cn } from "@/lib/utils";

import { Port } from "../board/board-canvas";
import { HealthBadge } from "../board/health-badge";
import type { DeveloperKey } from "@/integrations/contracts";
import { keyActivity, keyPort } from "@/integrations/utils/board";
import { KEY_SCOPE_LABEL } from "@/integrations/utils/developer";

export interface KeyNodeProps {
  keyRow: DeveloperKey;
  lit: boolean;
  now: number;
  onRoll: (key: DeveloperKey) => void;
  onRevoke: (key: DeveloperKey) => void;
  onHover: (id: string | null) => void;
}

/**
 * One secret key on the API board: name, live or test, scope, and when it
 * last made a call. Its port leads to the API in the middle of the board.
 */
export const KeyNode = memo(function KeyNode({
  keyRow,
  lit,
  now,
  onRoll,
  onRevoke,
  onHover,
}: KeyNodeProps) {
  const activity = keyActivity(keyRow, now);
  const expiring = keyRow.status === "expiring";
  return (
    <FramePanel
      fit
      className={cn(
        "overflow-visible p-0 transition-colors",
        lit && "border-primary"
      )}
      onMouseEnter={() => onHover(keyRow.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="flex flex-col gap-2.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-semibold tracking-tight text-foreground">
              {keyRow.name || "Unnamed key"}
            </span>
            <code className="truncate font-mono text-xs text-muted-foreground">
              {keyRow.prefix || "sk_••••"}
            </code>
          </div>
          <Badge
            variant={keyRow.environment === "live" ? "info-light" : "secondary"}
            radius="full"
          >
            {keyRow.environment === "live" ? "Live" : "Test"}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {expiring ? (
            <HealthBadge tone="warning" dot>
              Expiring
            </HealthBadge>
          ) : activity === "recent" ? (
            <HealthBadge tone="success" dot>
              In use
            </HealthBadge>
          ) : activity === "never" ? (
            <HealthBadge tone="neutral">Never used</HealthBadge>
          ) : (
            <HealthBadge tone="neutral" dot>
              Active
            </HealthBadge>
          )}
          <Badge variant="outline" radius="full">
            {KEY_SCOPE_LABEL[keyRow.scope]}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {keyRow.lastUsedAt
            ? `Last call ${formatRelativeTime(keyRow.lastUsedAt)}`
            : "No calls yet"}
          {expiring && keyRow.revokedAt
            ? ` · stops ${formatRelativeTime(keyRow.revokedAt)}`
            : ""}
        </p>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            type="button"
            onClick={() => onRoll(keyRow)}
          >
            <Icon icon={RefreshIcon} className="size-3.5" />
            Roll
          </Button>
          <Button
            size="sm"
            variant="ghost"
            type="button"
            onClick={() => onRevoke(keyRow)}
            className="text-destructive hover:text-destructive"
          >
            Revoke
          </Button>
        </div>
      </div>
      <Port
        id={keyPort(keyRow.id)}
        side="out"
        tone={
          expiring ? "warning" : activity === "recent" ? "primary" : "muted"
        }
      />
    </FramePanel>
  );
});
