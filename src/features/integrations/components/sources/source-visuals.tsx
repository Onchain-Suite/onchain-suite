"use client";

import {
  ArrowDataTransferHorizontalIcon,
  Clock01Icon,
  CursorPointer01Icon,
  File01Icon,
  FingerPrintIcon,
  FlashIcon,
  Globe02Icon,
  Upload04Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";
import { useState } from "react";

import { Icon, type IconSvgElement } from "@/components/common";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";

import { cn } from "@/lib/utils";

import { FRESHNESS } from "@/integrations/data/sources";
import type {
  DataSource,
  Freshness,
  SourceKindIcon,
} from "@/integrations/types/sources";
import { markSrc } from "@/integrations/utils/sources";

/** SourceKindIcon (data-layer key) -> icon, so the data stays React-free. */
export const KIND_ICON: Record<SourceKindIcon, IconSvgElement> = {
  fingerprint: FingerPrintIcon,
  network: Globe02Icon,
  "clipboard-list": File01Icon,
  "square-mouse-pointer": CursorPointer01Icon,
  "arrow-left-right": ArrowDataTransferHorizontalIcon,
};

export const FRESH_ICON: Record<Freshness, IconSvgElement> = {
  live: FlashIcon,
  scheduled: Clock01Icon,
  "one-off": Upload04Icon,
  "on-connect": Wallet01Icon,
};

export interface SourceMarkProps {
  /** Anything with a catalog id, a name and, when it is a vendor's, their domain. */
  source: Pick<DataSource, "id" | "name" | "domain">;
  /** `tile` puts the mark in ReUI's elevated IconTile, for catalog cards. */
  variant?: "plain" | "tile";
  className?: string;
}

/**
 * The vendor's own icon over a monogram fallback. Fetched from the vendor's
 * domain rather than drawn by us (a hand-made approximation of someone's logo is
 * their trademark rendered wrong). The monogram shows through whenever the
 * request fails - some block hotlinking, some have no icon at that size - so the
 * card looks finished either way. Anything we build ourselves has no domain and
 * makes no request.
 *
 * Vendor logos are drawn for a light background, and plenty are dark or white
 * marks, so in dark mode a logo sits on a near-white plate (`logo-plate`). The
 * monogram keeps the dark tile: it is our own text and reads there already.
 */
export function SourceMark({
  source,
  variant = "plain",
  className,
}: SourceMarkProps) {
  const [failed, setFailed] = useState(false);
  const src = markSrc(source);
  const show = src !== null && !failed;
  const content = show ? (
    // Vendor favicon by domain, painted over the monogram; falls back on error.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      className="size-1/2 object-contain"
      onError={() => setFailed(true)}
    />
  ) : (
    source.name[0]?.toUpperCase()
  );
  const plate = show && "dark:border-logo-plate-border dark:bg-logo-plate";

  if (variant === "tile") {
    return (
      <IconTile
        aria-hidden="true"
        variant="elevated"
        className={cn(
          "overflow-hidden text-sm font-semibold text-muted-foreground",
          plate,
          className
        )}
      >
        {content}
      </IconTile>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted text-sm font-semibold text-muted-foreground",
        plate,
        className
      )}
    >
      {content}
    </span>
  );
}

/** A freshness chip (Live / Scheduled / One-off) with its latency note on hover. */
export function FreshChip({ freshness }: { freshness: Freshness }) {
  return (
    <span
      title={FRESHNESS[freshness].can}
      className="inline-flex items-center gap-1 text-xs text-muted-foreground"
    >
      <Icon icon={FRESH_ICON[freshness]} className="size-3.5" />
      {FRESHNESS[freshness].label}
    </span>
  );
}

/** The freshness as a badge, for a header where the latency note sits beside it. */
export function FreshBadge({ freshness }: { freshness: Freshness }) {
  return (
    <Badge variant="outline" radius="full">
      <Icon icon={FRESH_ICON[freshness]} />
      {FRESHNESS[freshness].label}
    </Badge>
  );
}
