"use client";

import dynamic from "next/dynamic";

import { useOpenedOnce } from "@/integrations/hooks/use-opened-once";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import type { DataSource } from "@/integrations/types/sources";

// The connect dialogs carry every connector's form: loaded when one is first
// opened, not with the directory, then kept so closing animates.
const ConnectSourceDialog = dynamic(() =>
  import("./connect-source-dialog").then((m) => m.ConnectSourceDialog)
);
const ConnectAppDialog = dynamic(() =>
  import("../apps/connect-app-dialog").then((m) => m.ConnectAppDialog)
);

export interface LazyConnectDialogsProps {
  source: DataSource | null;
  app: AppRecipe | null;
  onCloseSource: () => void;
  onCloseApp: () => void;
}

/** The source and app connect dialogs, each fetched on its first open. */
export function LazyConnectDialogs({
  source,
  app,
  onCloseSource,
  onCloseApp,
}: LazyConnectDialogsProps) {
  const sourceMounted = useOpenedOnce(source);
  const appMounted = useOpenedOnce(app);
  return (
    <>
      {sourceMounted ? (
        <ConnectSourceDialog
          source={source}
          onOpenChange={(open) => {
            if (!open) onCloseSource();
          }}
        />
      ) : null}
      {appMounted ? (
        <ConnectAppDialog
          recipe={app}
          onOpenChange={(open) => {
            if (!open) onCloseApp();
          }}
        />
      ) : null}
    </>
  );
}
