"use client";

import {
  ArrowDataTransferHorizontalIcon,
  GridViewIcon,
  Megaphone01Icon,
  Notification03Icon,
  PaintBoardIcon,
  ShoppingBag01Icon,
  WorkflowSquare01Icon,
} from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { Icon, type IconSvgElement } from "@/components/common";

import { DirectoryFrame, DirectoryGroup } from "../directory/directory-frame";
import { DirectoryRail, type RailItem } from "../directory/directory-rail";
import { DirectorySearch } from "../directory/directory-search";
import { AppCard, type AppCardState } from "./app-card";
import { ConnectAppDialog } from "./connect-app-dialog";
import { appsQueries } from "@/integrations/apps.queries";
import {
  APP_CATEGORIES,
  APP_CATEGORY_LABEL,
  APP_RECIPES,
  appRecipeFor,
  appsInCategory,
  isConnectable,
} from "@/integrations/data/recipes/app-recipes";
import { useConnections } from "@/integrations/hooks/use-connections";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import type { RecipeCategory } from "@/integrations/types/connect-recipe";
import { findConnection } from "@/integrations/utils/connections";

const RAIL_ICON = "size-[15px] shrink-0";

const CATEGORY_ICON: Partial<Record<RecipeCategory, IconSvgElement>> = {
  notifications: Notification03Icon,
  content: PaintBoardIcon,
  "lead-capture": Megaphone01Icon,
  commerce: ShoppingBag01Icon,
  automation: WorkflowSquare01Icon,
  migrate: ArrowDataTransferHorizontalIcon,
};

const RAIL: RailItem<RecipeCategory | "all">[] = [
  {
    key: "all",
    label: "All",
    icon: <Icon icon={GridViewIcon} className={RAIL_ICON} />,
    count: APP_RECIPES.length,
  },
  ...APP_CATEGORIES.map((c) => ({
    key: c,
    label: APP_CATEGORY_LABEL[c],
    icon: (
      <Icon icon={CATEGORY_ICON[c] ?? GridViewIcon} className={RAIL_ICON} />
    ),
    count: appsInCategory(c).length,
  })),
];

const matches = (r: AppRecipe, term: string) =>
  `${r.name} ${r.gives} ${APP_CATEGORY_LABEL[r.category]}`
    .toLowerCase()
    .includes(term.toLowerCase());

export interface AppsDirectoryProps {
  /** An app to open on arrival (back from its OAuth consent screen). */
  reopen?: string | null;
}

/**
 * The Apps tab: tools that work beside OnchainSuite (alerts to Slack, designs
 * from Canva and Figma, leads from ad forms). Same frame as Sources: search
 * across the top, categories down the side, a connect dialog per app.
 */
export function AppsDirectory({ reopen = null }: AppsDirectoryProps) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<RecipeCategory | "all">("all");
  const [open, setOpen] = useState<AppRecipe | null>(null);
  useEffect(() => {
    const r = reopen ? appRecipeFor(reopen) : null;
    if (r) setOpen(r);
  }, [reopen]);

  const { connections, canManage, organizationId } = useConnections();
  const leadAds = useQuery({
    ...appsQueries.leadAdsEndpoint(organizationId),
    enabled: canManage && Boolean(organizationId),
  });

  const stateOf = useMemo(() => {
    const leadAdsReady = Boolean(leadAds.data);
    return (r: AppRecipe): AppCardState => {
      if (!isConnectable(r)) return "soon";
      const connected =
        r.id === "google-lead-ads"
          ? leadAdsReady
          : Boolean(findConnection(connections, r.id));
      return connected ? "connected" : "available";
    };
  }, [connections, leadAds.data]);

  const term = q.trim();
  const groups = term
    ? [
        {
          id: "results",
          label: "Results",
          items: APP_RECIPES.filter((r) => matches(r, term)),
        },
      ]
    : APP_CATEGORIES.filter((c) => cat === "all" || c === cat).map((c) => ({
        id: c,
        label: APP_CATEGORY_LABEL[c],
        items: appsInCategory(c),
      }));

  return (
    <>
      <DirectoryFrame
        search={
          <DirectorySearch
            value={q}
            onChange={setQ}
            label="Search apps"
            placeholder="Slack, Canva, Figma, Google Lead Ads…"
          />
        }
        rail={
          term ? undefined : (
            <DirectoryRail
              label="App categories"
              items={RAIL}
              value={cat}
              onChange={setCat}
            />
          )
        }
      >
        {groups.every((g) => g.items.length === 0) ? (
          <p className="text-sm text-ink-secondary">
            No app called &ldquo;{term}&rdquo; yet. Try Sources for data you
            want to bring in.
          </p>
        ) : (
          groups
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <DirectoryGroup key={g.id} label={g.label}>
                {g.items.map((r) => (
                  <AppCard
                    key={r.id}
                    recipe={r}
                    state={stateOf(r)}
                    onOpen={setOpen}
                  />
                ))}
              </DirectoryGroup>
            ))
        )}
      </DirectoryFrame>
      <ConnectAppDialog
        recipe={open}
        onOpenChange={(o) => {
          if (!o) setOpen(null);
        }}
      />
    </>
  );
}
