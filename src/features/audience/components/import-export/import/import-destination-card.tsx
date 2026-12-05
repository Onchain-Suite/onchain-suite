import { memo } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { ImportDestination } from "@/audience/hooks/use-import-destination";

interface ImportDestinationCardProps {
  destination: ImportDestination;
  chainRequired: boolean;
}

/** Required first step: contacts must land in a list (plus tags and chain). */
export const ImportDestinationCard = memo(function ImportDestinationCard({
  destination,
  chainRequired,
}: ImportDestinationCardProps) {
  const {
    selectedListId,
    setSelectedListId,
    importTags,
    setImportTags,
    newListName,
    setNewListName,
    selectedChain,
    setSelectedChain,
    chainsLoading,
    supportedChains,
    listsLoading,
    importLists,
    createListMutation,
  } = destination;
  return (
    <div className="mb-6 rounded-2xl border border-border bg-card p-5">
      <h3 className="text-sm font-medium text-foreground">
        Where should these contacts go?
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Every import lands in a list. Choose one, or create a new list for this
        batch.
      </p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            List <span className="text-destructive">*</span>
          </label>
          <Select value={selectedListId} onValueChange={setSelectedListId}>
            <SelectTrigger>
              <SelectValue
                placeholder={listsLoading ? "Loading lists…" : "Choose a list"}
              />
            </SelectTrigger>
            <SelectContent>
              {importLists.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="mt-2 flex gap-2">
            <input
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && newListName.trim()) {
                  e.preventDefault();
                  createListMutation.mutate(newListName.trim());
                }
              }}
              placeholder="…or create a new list"
              className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="button"
              disabled={!newListName.trim() || createListMutation.isPending}
              onClick={() => createListMutation.mutate(newListName.trim())}
              className="h-9 shrink-0 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
              {createListMutation.isPending ? "Creating…" : "Create"}
            </button>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Tags{" "}
            <span className="font-normal text-muted-foreground">
              (recommended)
            </span>
          </label>
          <input
            value={importTags}
            onChange={(e) => setImportTags(e.target.value)}
            placeholder="e.g. newsletter, q3-import"
            className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Comma-separated. Tags make this batch easy to find and segment later
            - we recommend adding at least one.
          </p>
        </div>
      </div>
      <div className="mt-5 border-t border-border pt-5">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          Enrich wallets on{" "}
          {chainRequired ? (
            <span className="text-destructive">*</span>
          ) : (
            <span className="font-normal text-muted-foreground">
              (optional - no wallet column in this file)
            </span>
          )}
        </label>
        <Select value={selectedChain} onValueChange={setSelectedChain}>
          <SelectTrigger className="sm:max-w-xs">
            <SelectValue
              placeholder={
                chainsLoading
                  ? "Loading chains…"
                  : "Choose a chain (e.g. ADI, Ethereum)"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {supportedChains.map((c) => (
              <SelectItem key={c.slug} value={c.slug}>
                {c.label}
                {c.testnet ? " (testnet)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="mt-1.5 text-xs text-muted-foreground">
          The chain we enrich these wallets on. A per-row{" "}
          <span className="font-medium">Chain</span> column (mapped below)
          overrides this for individual wallets - so an ADI file is enriched on
          ADI, not Ethereum.
        </p>
      </div>
    </div>
  );
});
