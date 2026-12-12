"use client";

import { Badge, type BadgeProps } from "@/components/reui/badge";

import { CatalogCard } from "../directory/catalog-card";
import { SourceMark } from "../sources/source-visuals";
import { APP_CATEGORY_LABEL } from "@/integrations/data/recipes/app-recipes";
import type { AppRecipe } from "@/integrations/types/app-recipe";

export type AppCardState = "connected" | "available" | "soon";

interface StateBadge {
  label: string;
  variant: BadgeProps["variant"];
}

const BADGE: Record<AppCardState, StateBadge> = {
  connected: { label: "Connected", variant: "success-light" },
  available: { label: "Not set up", variant: "outline" },
  soon: { label: "Coming soon", variant: "outline" },
};

const VIA: Record<AppRecipe["mode"], string> = {
  oauth: "Sign in with the app",
  "guided-key": "API key",
  "inbound-url": "Webhook URL",
  file: "File upload",
};

export interface AppCardProps {
  recipe: AppRecipe;
  state: AppCardState;
  onOpen: (recipe: AppRecipe) => void;
}

/** One app in the Apps grid, on the card Sources and Migrate share. */
export function AppCard({ recipe, state, onOpen }: AppCardProps) {
  const badge = BADGE[state];
  return (
    <CatalogCard
      mark={<SourceMark source={recipe} variant="tile" />}
      status={<Badge variant={badge.variant}>{badge.label}</Badge>}
      title={recipe.name}
      subtitle={state === "soon" ? "Coming soon" : VIA[recipe.mode]}
      description={recipe.gives}
      dimmed={state === "soon"}
      onOpen={() => onOpen(recipe)}
      footer={
        <Badge variant="outline">{APP_CATEGORY_LABEL[recipe.category]}</Badge>
      }
    />
  );
}
