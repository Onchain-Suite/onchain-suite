"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import type { CSSProperties } from "react";

import { Icon } from "@/components/common";
import { DotField } from "@/components/common/dot-field";

import { defaultLogos } from "@/hooks/client/use-get-logo";
import { BrandLogo } from "@/layout/components/brand-logo";
import { cn } from "@/lib/utils";

import "./brand-panel.css";
import { SourceMark } from "../sources/source-visuals";
import { brandColorFor } from "@/integrations/data/brand-colors";
import type { DataSource } from "@/integrations/types/sources";

/** The vendor being connected: its catalog id, name and domain. */
export type BrandIdentity = Pick<DataSource, "id" | "name" | "domain">;

export interface BrandPanelProps {
  brand: BrandIdentity;
  className?: string;
}

// 48px tiles in the phone strip, 96px on the panel, with a soft shadow and a
// slight opposite tilt each, after the reference.
const TILE =
  "connect-tile flex size-12 shrink-0 items-center justify-center rounded-xl shadow-md md:size-24 md:rounded-2xl md:shadow-lg";

/** The connector between the tiles: four dots, a dot travelling along them,
 *  then an arrow. Across on a phone, down on the panel. */
function Connector() {
  return (
    <span
      aria-hidden="true"
      className="flex items-center gap-1.5 text-muted-foreground md:flex-col md:gap-2"
    >
      <span className="relative flex items-center gap-1.5 md:flex-col md:gap-2">
        {[0, 1, 2, 3].map((n) => (
          <span
            key={n}
            className="size-1 rounded-full bg-muted-foreground/40 md:size-1.5"
          />
        ))}
        <span className="connect-dot absolute top-1/2 -mt-1 -ml-1 size-2 rounded-full bg-primary md:top-0 md:left-1/2 md:mt-0" />
      </span>
      <Icon
        icon={ArrowDown01Icon}
        className="size-4 -rotate-90 md:size-5 md:rotate-0"
      />
    </span>
  );
}

/**
 * The left side of a connect dialog: the vendor's logo on a tile in their
 * brand colour, a dotted connector pointing down, and our mark on a plain
 * tile. Below `md` it folds into a short strip across the top with the
 * connector pointing right. The brand colour is the only hex in the dialog:
 * the logo itself sits on a light plate so it reads on any brand colour, in
 * light and dark.
 */
export function BrandPanel({ brand, className }: BrandPanelProps) {
  const color = brandColorFor(brand.id);
  const tint = color ? ({ "--brand": color } as CSSProperties) : undefined;

  return (
    <div
      className={cn(
        "relative isolate flex items-center justify-center gap-3 overflow-hidden border-b border-border bg-muted/60 px-6 py-4",
        "md:flex-col md:gap-5 md:border-r md:border-b-0 md:px-8 md:py-14",
        className
      )}
    >
      <DotField className="h-full text-foreground/15 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      <p className="sr-only">Connecting {brand.name} to OnchainSuite</p>

      <span
        aria-hidden="true"
        style={tint}
        className={cn(
          TILE,
          "p-1.5 md:-rotate-3 md:p-3",
          color ? "bg-(--brand)" : "border border-border bg-muted"
        )}
      >
        <SourceMark
          source={brand}
          className="size-full rounded-md border-0 bg-background text-lg md:rounded-xl md:text-3xl dark:bg-logo-plate [&_img]:size-3/4"
        />
      </span>

      <Connector />

      <span
        aria-hidden="true"
        className={cn(
          TILE,
          "connect-tile--second border border-border bg-background md:rotate-3 dark:bg-logo-plate"
        )}
      >
        <BrandLogo
          src={defaultLogos.lightIcon}
          fallbackSrc={defaultLogos.lightIcon}
          alt=""
          size={56}
          className="size-7 object-contain md:size-14"
        />
      </span>
    </div>
  );
}
