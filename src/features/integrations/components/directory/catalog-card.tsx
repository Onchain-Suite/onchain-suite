import type { ReactNode } from "react";

import { DotField } from "@/components/common/dot-field";
import { Frame, FramePanel } from "@/components/reui/frame";

import { cn } from "@/lib/utils";

export interface CatalogCardProps {
  /** The brand logo in its icon tile. */
  mark: ReactNode;
  /** One state badge, top right. Left out when there is no state to show. */
  status?: ReactNode;
  title: string;
  /** Who makes it, or what kind of tool it is: one line, truncated. */
  subtitle: string;
  /** What it brings, clamped to two lines so every card in a row matches. */
  description: string;
  /** Pinned to the bottom: freshness or coverage, and the category chip. */
  footer: ReactNode;
  /** Dims a card that cannot be used yet ("Soon"). */
  dimmed?: boolean;
  onOpen: () => void;
}

/**
 * The card Sources and Migrate share, after ReUI's `card-30` tile (icon tile
 * top left, state badge top right, then the name and its line) with `card-5`
 * and `card-16`'s dotted header behind the icon row. Each card is its own
 * Frame, as `card-5`'s are, so the directory grids keep their own gaps.
 *
 * The whole card is one button, as before: the panel carries no padding of its
 * own so the button can fill it edge to edge, and it takes the panel's padding
 * tokens instead. Everything inside is a span, so the button stays valid HTML
 * and its accessible name is the card's text, name first.
 */
export function CatalogCard({
  mark,
  status,
  title,
  subtitle,
  description,
  footer,
  dimmed = false,
  onOpen,
}: CatalogCardProps) {
  return (
    <Frame spacing="default" className={cn("h-full", dimmed && "opacity-70")}>
      <FramePanel className="flex p-0 transition-colors hover:bg-muted dark:hover:bg-muted/50">
        <button
          type="button"
          onClick={onOpen}
          className="relative isolate flex w-full flex-col gap-3 rounded-(--frame-panel-radius) px-(--frame-panel-px) py-(--frame-panel-py) text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          <DotField />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-medium text-foreground">
              {title}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {subtitle}
            </span>
          </span>
          {/* Drawn first, read after the name: the accessible name starts
              with the tool, as it did before the badge moved up here. */}
          <span className="order-first flex items-start justify-between gap-3 pb-1">
            {mark}
            {status}
          </span>
          <span className="line-clamp-2 text-xs text-muted-foreground">
            {description}
          </span>
          <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
            {footer}
          </span>
        </button>
      </FramePanel>
    </Frame>
  );
}
