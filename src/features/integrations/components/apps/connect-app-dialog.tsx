"use client";

import { useState } from "react";

import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";

import { ConnectDialogShell } from "../connect/connect-dialog-shell";
import { ConnectFacts } from "../connect/connect-facts";
import { ContentAppPanel } from "./content-app-panel";
import { LeadAdsPanel } from "./lead-ads/lead-ads-panel";
import { SlackPanel } from "./slack/slack-panel";
import { isConnectable } from "@/integrations/data/recipes/app-recipes";
import { requestSource } from "@/integrations/hooks/use-requested-sources";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import { appTitle } from "@/integrations/utils/connect-copy";

export interface ConnectAppDialogProps {
  recipe: AppRecipe | null;
  onOpenChange: (open: boolean) => void;
}

/** Who connects, what we read and write: one line each. */
function Facts({ recipe }: { recipe: AppRecipe }) {
  return (
    <ConnectFacts
      facts={[
        { label: "Who should connect", value: recipe.whoShouldConnect },
        { label: "What we read", value: recipe.whatWeRead.join(" ") },
        { label: "What we write", value: recipe.whatWeWrite.join(" ") },
      ]}
    />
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
  const live = recipe ? isConnectable(recipe) : false;
  return (
    <ConnectDialogShell
      brand={recipe}
      onOpenChange={onOpenChange}
      facts="none"
      title={
        recipe ? (
          <span className="flex items-center gap-2">
            {appTitle(recipe, live)}
            {live ? null : <Badge variant="outline">Coming soon</Badge>}
          </span>
        ) : (
          ""
        )
      }
      description={recipe?.gives}
    >
      {recipe ? (
        <>
          {live ? <Facts recipe={recipe} /> : null}
          <Panel recipe={recipe} />
        </>
      ) : null}
    </ConnectDialogShell>
  );
}
