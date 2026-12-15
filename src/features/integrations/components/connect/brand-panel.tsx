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

const TILE =
  "connect-tile flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs md:size-16 md:rounded-2xl";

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
        "md:flex-col md:gap-0 md:border-r md:border-b-0 md:px-8 md:py-12",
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
          "p-1 md:p-2",
          color ? "bg-(--brand)" : "border border-border bg-muted"
        )}
      >
        <SourceMark
          source={brand}
          className="size-full rounded-lg border-0 bg-background md:rounded-xl dark:bg-logo-plate"
        />
      </span>

      <span
        aria-hidden="true"
        className="flex items-center text-muted-foreground md:flex-col"
      >
        <span className="relative h-0 w-8 border-t-2 border-dotted border-border md:my-2 md:h-12 md:w-0 md:border-t-0 md:border-l-2">
          <span className="connect-dot absolute -mt-[5px] -ml-1 size-2 rounded-full bg-primary md:mt-0 md:-ml-[5px]" />
        </span>
        <Icon
          icon={ArrowDown01Icon}
          className="size-4 -rotate-90 md:mb-2 md:rotate-0"
        />
      </span>

      <span
        aria-hidden="true"
        className={cn(
          TILE,
          "connect-tile--second border border-border bg-background dark:bg-logo-plate"
        )}
      >
        <BrandLogo
          src={defaultLogos.lightIcon}
          fallbackSrc={defaultLogos.lightIcon}
          alt=""
          size={36}
          className="size-6 object-contain md:size-9"
        />
      </span>
    </div>
  );
}
