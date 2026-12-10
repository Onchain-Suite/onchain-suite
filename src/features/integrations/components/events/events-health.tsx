"use client";

import { MoreVerticalIcon } from "@hugeicons/core-free-icons";

import { Icon, type IconSvgElement } from "@/components/common";
import { Badge, type BadgeProps } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { HealthState, HealthTile } from "@/integrations/utils/events";

/** The badge each state earns. `checking` earns none: nothing is known yet. */
interface StateBadge {
  label: string;
  variant: BadgeProps["variant"];
}

const STATE_BADGE: Partial<Record<HealthState, StateBadge>> = {
  live: { label: "Live", variant: "success-light" },
  test: { label: "Test only", variant: "warning-light" },
  waiting: { label: "Waiting", variant: "warning-light" },
  none: { label: "Not set up", variant: "outline" },
  error: { label: "Error", variant: "destructive-light" },
};

export interface HealthTileAction {
  label: string;
  icon: IconSvgElement;
  onSelect: () => void;
}

export interface EventsHealthItem {
  tile: HealthTile;
  icon: IconSvgElement;
  /** Real actions only; the menu is left out when there are none. */
  actions?: HealthTileAction[];
}

/**
 * How current each source of events is, as ReUI `card-30` stat tiles: icon
 * tile and actions top, the figure, its label, then a state badge with what
 * the figure means, so the tile reads without the table under it.
 */
export function EventsHealth({ items }: { items: EventsHealthItem[] }) {
  return (
    <section aria-label="Data health">
      <Frame spacing="default" className="@container">
        <div className="grid gap-1 @xl:grid-cols-2">
          {items.map((item) => (
            <HealthTileCard key={item.tile.label} {...item} />
          ))}
        </div>
      </Frame>
    </section>
  );
}

function HealthTileCard({ tile, icon, actions = [] }: EventsHealthItem) {
  const badge = STATE_BADGE[tile.state];
  return (
    <FramePanel className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <IconTile aria-hidden="true" variant="elevated" size="sm">
          <Icon icon={icon} />
        </IconTile>
        {actions.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${tile.label} actions`}
                className="text-muted-foreground"
              >
                <Icon icon={MoreVerticalIcon} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-40" align="end">
              <DropdownMenuGroup>
                {actions.map((a) => (
                  <DropdownMenuItem key={a.label} onSelect={a.onSelect}>
                    <Icon icon={a.icon} />
                    {a.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="text-xl leading-tight font-medium text-foreground">
          {tile.headline}
        </p>
        <span className="text-xs leading-relaxed text-muted-foreground">
          {tile.label}
        </span>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {badge ? <Badge variant={badge.variant}>{badge.label}</Badge> : null}
        <span className="min-w-0 text-xs text-muted-foreground">
          {tile.detail}
        </span>
      </div>
    </FramePanel>
  );
}
