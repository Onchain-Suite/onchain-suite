import {
  ArrowDown01Icon,
  Delete02Icon,
  Download04Icon,
  PlusSignIcon,
  RefreshIcon,
  Upload04Icon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { memo, useState } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { cn } from "@/lib/utils";

import { ImportContractsDialog } from "@/audience/components/import-contracts-dialog";
import { IMPORT_EXPORT_HREF } from "@/audience/constants/audience-page";
import { EnrichmentControl } from "@/intelligence/client";

const ArrowDownTrayIcon = hugeicon(Download04Icon, "ArrowDownTrayIcon");
const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const ArrowUpTrayIcon = hugeicon(Upload04Icon, "ArrowUpTrayIcon");
const ChevronDownIcon = hugeicon(ArrowDown01Icon, "ChevronDownIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");
const TrashIcon = hugeicon(Delete02Icon, "TrashIcon");

interface AudiencePageActionsProps {
  syncing: boolean;
  syncProgress: number;
  syncPending: boolean;
  onSync: () => void;
  showDeleteAll: boolean;
  onDeleteAll: () => void;
}

function syncLabel(syncing: boolean, progress: number): string {
  if (!syncing) return "Find new wallets";
  return progress > 0 ? `Finding ${progress}%` : "Finding…";
}

/** The header's action row: Data menu, the Find-wallets split button, enrichment and Delete all. */
export const AudiencePageActions = memo(function AudiencePageActions({
  syncing,
  syncProgress,
  syncPending,
  onSync,
  showDeleteAll,
  onDeleteAll,
}: AudiencePageActionsProps) {
  const [contractImportOpen, setContractImportOpen] = useState(false);
  const syncDisabled = syncPending || syncing;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Contact data (CSV in/out) grouped under one menu; the on-chain
          actions live on the Sync split button beside it. */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="rounded-xl">
            Data
            <ChevronDownIcon className="ml-2 size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={IMPORT_EXPORT_HREF}>
              <ArrowUpTrayIcon className="mr-2 size-4" aria-hidden="true" />
              Import CSV
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={IMPORT_EXPORT_HREF}>
              <ArrowDownTrayIcon className="mr-2 size-4" aria-hidden="true" />
              Export
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Sync + Import contracts are one control: importing contracts kicks
          off a sync, so they live together instead of as two toolbar buttons. */}
      <div className="inline-flex">
        <Button
          className="rounded-l-xl rounded-r-none"
          disabled={syncDisabled}
          onClick={onSync}
          title="Finds NEW wallets: pulls the holders of your indexed contracts into the audience. To refresh on-chain data for wallets you already have, use 'Refresh data'."
        >
          <ArrowPathIcon
            className={cn("mr-2 size-4", syncing && "animate-spin")}
            aria-hidden="true"
          />
          {syncLabel(syncing, syncProgress)}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              className="rounded-l-none rounded-r-xl border-l border-primary-foreground/25 px-2"
              disabled={syncDisabled}
              aria-label="More options"
            >
              <ChevronDownIcon className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setContractImportOpen(true)}>
              <PlusIcon className="mr-2 size-4" aria-hidden="true" />
              Import contracts…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {/* Enrichment refresh, surfaced here (not just in Intelligence) so users
          managing wallets can see when data was last enriched and re-run it.
          "Sync" adds wallets; "Enrich" refreshes their metrics. */}
      <EnrichmentControl />
      {showDeleteAll ? (
        <Button
          variant="outline"
          className="rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onDeleteAll}
        >
          <TrashIcon className="mr-2 size-4" aria-hidden="true" />
          Delete all
        </Button>
      ) : null}
      <ImportContractsDialog
        open={contractImportOpen}
        onOpenChange={setContractImportOpen}
        onImported={onSync}
      />
    </div>
  );
});
