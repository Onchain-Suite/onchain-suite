"use client";

import { Badge, type BadgeProps } from "@/components/reui/badge";

import { CatalogCard } from "../directory/catalog-card";
import { SourceMark } from "../sources/source-visuals";
import { APP_CATEGORY_LABEL } from "@/integrations/data/recipes/app-recipes";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import type { SourceStatus } from "@/integrations/types/sources";

interface StateBadge {
  label: string;
  variant: BadgeProps["variant"];
}

/** The same badges a source card shows, so the two sit in one grid. */
const BADGE: Record<SourceStatus, StateBadge> = {
  connected: { label: "Connected", variant: "success-light" },
  available: { label: "Not set up", variant: "outline" },
  soon: { label: "Soon", variant: "outline" },
};

const VIA: Record<AppRecipe["mode"], string> = {
  oauth: "Sign in with the app",
  "guided-key": "API key",
  "inbound-url": "Webhook URL",
  file: "File upload",
};

export interface AppCardProps {
  recipe: AppRecipe;
  state: SourceStatus;
  onOpen: (recipe: AppRecipe) => void;
}

/** One app in the Sources grid, on the card sources and Migrate share. It
 *  names how the app connects where a source names who built it. */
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
