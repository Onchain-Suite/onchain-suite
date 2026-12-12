"use client";

import { useState } from "react";

import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { SourceMark } from "../sources/source-visuals";
import { ContentAppPanel } from "./content-app-panel";
import { LeadAdsPanel } from "./lead-ads/lead-ads-panel";
import { SlackPanel } from "./slack/slack-panel";
import { isConnectable } from "@/integrations/data/recipes/app-recipes";
import { requestSource } from "@/integrations/hooks/use-requested-sources";
import type { AppRecipe } from "@/integrations/types/app-recipe";

export interface ConnectAppDialogProps {
  recipe: AppRecipe | null;
  onOpenChange: (open: boolean) => void;
}

function Facts({ recipe }: { recipe: AppRecipe }) {
  const rows = [
    { label: "Who should connect", items: [recipe.whoShouldConnect] },
    { label: "What we read", items: recipe.whatWeRead },
    { label: "What we write", items: recipe.whatWeWrite },
  ].filter((r) => r.items.some(Boolean));
  if (rows.length === 0) return null;
  return (
    <dl className="grid gap-2 text-sm">
      {rows.map((r) => (
        <div key={r.label} className="space-y-0.5">
          <dt className="text-xs font-medium text-foreground">{r.label}</dt>
          {r.items.map((item) => (
            <dd key={item} className="text-muted-foreground">
              {item}
            </dd>
          ))}
        </div>
      ))}
    </dl>
  );
}

function ComingSoon({ recipe }: { recipe: AppRecipe }) {
  const [asked, setAsked] = useState(false);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {recipe.name} isn&apos;t built yet, so there&apos;s nothing to connect
        today. Tell us you need it and it moves up the list.
      </p>
      {asked ? (
        <p className="text-sm text-success">
          Noted in this browser. To have it counted, tell us at
          support@onchainsuite.com.
        </p>
      ) : (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            requestSource(recipe.name);
            setAsked(true);
          }}
        >
          Ask for {recipe.name}
        </Button>
      )}
    </div>
  );
}

function Panel({ recipe }: { recipe: AppRecipe }) {
  if (!isConnectable(recipe)) return <ComingSoon recipe={recipe} />;
  switch (recipe.id) {
    case "slack":
      return <SlackPanel />;
    case "google-lead-ads":
      return <LeadAdsPanel recipe={recipe} />;
    default:
      return <ContentAppPanel recipe={recipe} />;
  }
}

/** One app: what it reads and writes, then its own connect panel. A
 *  coming-soon app says so and offers no connect button. */
export function ConnectAppDialog({
  recipe,
  onOpenChange,
}: ConnectAppDialogProps) {
  return (
    <Dialog open={Boolean(recipe)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] gap-5 overflow-y-auto sm:max-w-2xl">
        {recipe ? (
          <>
            <DialogHeader className="flex-row items-start gap-3 text-left">
              <SourceMark source={recipe} />
              <div className="flex min-w-0 flex-col gap-0.5">
                <DialogTitle className="flex items-center gap-2">
                  {isConnectable(recipe)
                    ? `Connect ${recipe.name}`
                    : recipe.name}
                  {isConnectable(recipe) ? null : (
                    <Badge variant="outline">Coming soon</Badge>
                  )}
                </DialogTitle>
                <DialogDescription>{recipe.gives}</DialogDescription>
              </div>
            </DialogHeader>
            {isConnectable(recipe) ? <Facts recipe={recipe} /> : null}
            <Panel recipe={recipe} />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
