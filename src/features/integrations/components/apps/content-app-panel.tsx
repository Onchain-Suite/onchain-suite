"use client";

import Link from "next/link";

import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { OauthConnectPanel } from "../connect/oauth-connect-panel";
import { AppDisconnect } from "./app-disconnect";
import { useConnection } from "@/integrations/hooks/use-connections";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import { connectionLabel } from "@/integrations/utils/connections";
import { APPS_RETURN_TO } from "@/integrations/utils/oauth-return";

export interface ContentAppPanelProps {
  recipe: AppRecipe;
}

/**
 * Canva or Figma from the Apps tab: connect here, then use it where images
 * go, in the email editor. There is nothing else to set up.
 */
export function ContentAppPanel({ recipe }: ContentAppPanelProps) {
  const { connection, isLoading, organizationId } = useConnection(recipe.id);

  if (isLoading) return <Skeleton className="h-28 w-full rounded-xl" />;
  if (!connection) {
    return (
      <OauthConnectPanel
        def={{ id: recipe.id, label: recipe.name }}
        orgId={organizationId}
        returnTo={APPS_RETURN_TO}
      />
    );
  }

  const who = connectionLabel(connection);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="truncate text-sm font-medium text-foreground">
          {who ? `Connected as ${who}` : `${recipe.name} connected`}
        </span>
        <Badge variant="success-light" radius="full">
          Connected
        </Badge>
        <span className="ml-auto">
          <AppDisconnect
            id={recipe.id}
            name={recipe.name}
            consequence={`Import from ${recipe.name} stops working in the email editor. Images already in your emails stay.`}
          />
        </span>
      </div>
      <p className="text-sm text-muted-foreground">
        Open an email in the editor and choose Import from {recipe.name} under
        Insert.
      </p>
      <Button asChild size="sm" variant="outline" className="self-start">
        <Link href="/campaigns">Go to campaigns</Link>
      </Button>
    </div>
  );
}
