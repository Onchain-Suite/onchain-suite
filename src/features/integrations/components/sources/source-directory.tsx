"use client";

import {
  CheckmarkCircle02Icon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { AppCard } from "../apps/app-card";
import { ConnectAppDialog } from "../apps/connect-app-dialog";
import { DirectoryFrame, DirectoryGroup } from "../directory/directory-frame";
import { DirectoryRail } from "../directory/directory-rail";
import { DirectorySearch } from "../directory/directory-search";
import { ConnectSourceDialog } from "./connect-source-dialog";
import { SourceCard } from "./source-card";
import { SourceDetail } from "./source-detail";
import { SOURCE_RAIL } from "./source-rail";
import { ImportContractsDialog } from "@/audience/client";
import { appRecipeFor } from "@/integrations/data/recipes/app-recipes";
import { useAppStatus } from "@/integrations/hooks/use-app-status";
import {
  requestSource,
  useRequestedSources,
} from "@/integrations/hooks/use-requested-sources";
import { useSourceStatus } from "@/integrations/hooks/use-source-status";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import type { DataSource } from "@/integrations/types/sources";
import {
  type DirectoryCategory,
  directorySections,
  entryKey,
} from "@/integrations/utils/source-directory";
import { fallbackSources, sourceForParam } from "@/integrations/utils/sources";
import { projectSettingsQueries } from "@/settings";

export interface SourceDirectoryProps {
  /** A source to open on arrival (`?source=`, back from Google sign-in). */
  reopen?: string | null;
  /** An app to open on arrival (`?connect=`, back from its OAuth consent). */
  reopenApp?: string | null;
}

/**
 * The Sources tab: a search box over everything, a category rail for browsing,
 * and a detail + connect flow. Browse and search are different questions, so the
 * rail shows while idle and the search spans every category at once. A search
 * miss records the tool name (the honest ranking of what to build next) and
 * offers the two universal fallbacks. The apps (Lead capture, then Slack,
 * Canva and Figma) are categories here too, and open their own dialog.
 */
export function SourceDirectory({
  reopen = null,
  reopenApp = null,
}: SourceDirectoryProps) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<DirectoryCategory | "all">("all");
  const [detail, setDetail] = useState<DataSource | null>(null);
  const [connecting, setConnecting] = useState<DataSource | null>(null);
  const [app, setApp] = useState<AppRecipe | null>(null);
  // `?source=`: open that source's dialog (back from Google sign-in).
  useEffect(() => {
    const s = reopen ? sourceForParam(reopen) : null;
    if (s) setConnecting(s);
  }, [reopen]);
  // `?connect=` or back from an app's consent screen: open that app.
  useEffect(() => {
    const r = reopenApp ? appRecipeFor(reopenApp) : null;
    if (r) setApp(r);
  }, [reopenApp]);
  const [contractsOpen, setContractsOpen] = useState(false);
  const requested = useRequestedSources();

  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();

  const statusFor = useSourceStatus();
  const appStatusFor = useAppStatus();

  // "Your contracts" opens the contract-import dialog; everything else opens
  // the connect dialog (a real form when the backend has the connector).
  const handleConnect = (s: DataSource) => {
    if (s.id === "contracts") {
      setContractsOpen(true);
      return;
    }
    setConnecting(s);
  };

  const term = q.trim();
  const sections = useMemo(() => directorySections(term, cat), [term, cat]);
  const missed = Boolean(term) && sections[0]?.entries.length === 0;

  const connectDialog = (
    <>
      <ConnectSourceDialog
        source={connecting}
        onOpenChange={(open) => {
          if (!open) setConnecting(null);
        }}
      />
      <ConnectAppDialog
        recipe={app}
        onOpenChange={(open) => {
          if (!open) setApp(null);
        }}
      />
    </>
  );

  const contractsDialog = (
    <ImportContractsDialog
      open={contractsOpen}
      onOpenChange={setContractsOpen}
      onImported={() => {
        queryClient.invalidateQueries({
          queryKey: projectSettingsQueries.detail(organizationId).queryKey,
        });
      }}
    />
  );

  if (detail) {
    return (
      <>
        <div className="min-h-0 flex-1 md:overflow-y-auto md:pr-1">
          <SourceDetail
            source={detail}
            status={statusFor(detail)}
            onBack={() => setDetail(null)}
            onConnect={handleConnect}
          />
        </div>
        {connectDialog}
        {contractsDialog}
      </>
    );
  }

  const asked = requested.some((r) => r.toLowerCase() === term.toLowerCase());

  return (
    <>
      <DirectoryFrame
        search={
          <DirectorySearch
            value={q}
            onChange={setQ}
            label="Search sources"
            placeholder="What do you already use? Privy, Segment, a spreadsheet, your contracts…"
          />
        }
        // The rail is hidden while searching: a category filter and a search
        // that already spans every category are two answers to one question.
        rail={
          term ? undefined : (
            <DirectoryRail
              label="Source categories"
              items={SOURCE_RAIL}
              value={cat}
              onChange={setCat}
            />
          )
        }
      >
        {missed ? (
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-foreground">
              No one-click connection for &ldquo;{term}&rdquo; yet
            </h2>
            <p className="max-w-xl text-sm text-ink-secondary">
              Tell us and it goes on the list - what people search for here is
              how we choose what to build next. Either way your data can come in
              today: post it to a webhook, or call <code>track()</code> from
              your own app.
            </p>
            {asked ? (
              <p className="inline-flex items-center gap-1.5 text-sm text-success">
                <Icon icon={CheckmarkCircle02Icon} className="size-4" />
                Noted in this browser. To have it counted, tell us at
                support@onchainsuite.com.
              </p>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  if (requestSource(term))
                    toast.success(`Noted. We'll look at ${term}`);
                }}
              >
                <Icon icon={PlusSignIcon} className="mr-1.5 size-4" />
                Ask for {term}
              </Button>
            )}
            <div className="grid gap-3 pt-2 sm:grid-cols-2 xl:grid-cols-3">
              {fallbackSources().map((s) => (
                <SourceCard
                  key={s.id}
                  source={s}
                  status={statusFor(s)}
                  onOpen={setDetail}
                />
              ))}
            </div>
          </section>
        ) : (
          sections.map((g) => (
            <DirectoryGroup key={g.id} label={g.label}>
              {g.entries.map((e) =>
                e.type === "app" ? (
                  <AppCard
                    key={entryKey(e)}
                    recipe={e.item}
                    state={appStatusFor(e.item)}
                    onOpen={setApp}
                  />
                ) : (
                  <SourceCard
                    key={entryKey(e)}
                    source={e.item}
                    status={statusFor(e.item)}
                    onOpen={setDetail}
                  />
                )
              )}
            </DirectoryGroup>
          ))
        )}
      </DirectoryFrame>

      {connectDialog}
      {contractsDialog}
    </>
  );
}
