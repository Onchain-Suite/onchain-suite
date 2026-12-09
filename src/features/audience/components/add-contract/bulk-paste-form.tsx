"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { audienceKeys } from "@/audience/audience.queries";
import { parseContractLines } from "@/audience/utils/contract-lines";
import { projectSettingsQueries, projectSettingsService } from "@/settings";

export interface BulkPasteFormProps {
  orgId: string | null;
  enabled: boolean;
  onClose: () => void;
  onImported?: () => void;
}

/**
 * Many addresses at once, tracked for holder sync only (no event indexing):
 * saved to project settings, then Sync wallets pulls their holders in.
 */
export function BulkPasteForm({
  orgId,
  enabled,
  onClose,
  onImported,
}: BulkPasteFormProps) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [defaultChain, setDefaultChain] = useState("");

  const chainsQuery = useQuery({
    ...projectSettingsQueries.supportedChains(orgId),
    enabled: enabled && Boolean(orgId),
  });
  // Holder discovery only has an EVM data plane - hide chains with no plane
  // (e.g. Solana) so a user can't add contracts that would return no holders.
  const chains = useMemo(
    () => (chainsQuery.data ?? []).filter((c) => c.family === "evm"),
    [chainsQuery.data]
  );
  const effectiveDefault =
    defaultChain ||
    (chains.find((c) => c.slug === "eth-mainnet")?.slug ??
      chains[0]?.slug ??
      "");

  const parsed = useMemo(
    () => parseContractLines(text, effectiveDefault),
    [text, effectiveDefault]
  );

  const importMutation = useMutation({
    mutationFn: async () => {
      const settings = await projectSettingsService.getProjectSettings();
      const existing = settings.contractAddresses ?? [];
      const seen = new Set(
        existing
          .filter((c) => c.address)
          .map(
            (c) => `${(c.chain ?? "").toLowerCase()}:${c.address.toLowerCase()}`
          )
      );
      const additions = parsed.rows.filter(
        (r) => !seen.has(`${r.chain.toLowerCase()}:${r.address.toLowerCase()}`)
      );
      if (additions.length === 0) return { added: 0 };
      await projectSettingsService.saveProjectSettings({
        ...settings,
        contractAddresses: [
          ...existing,
          ...additions.map((r) => ({ address: r.address, chain: r.chain })),
        ],
      });
      return { added: additions.length };
    },
    onSuccess: ({ added }) => {
      if (added > 0) {
        toast.success(
          `${added} contract${added === 1 ? "" : "s"} added - syncing their holders now.`
        );
        queryClient.invalidateQueries({ queryKey: audienceKeys.all });
        setText("");
        onClose();
        onImported?.();
      } else {
        toast.info("Those contracts are already tracked.");
      }
    },
    onError: (error: unknown) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to import contracts"
      );
    },
  });

  return (
    <>
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          Paste contract addresses, one per line. Sync wallets then pulls the
          wallets that hold them into your audience, tagged by chain. To index a
          contract&apos;s events, add it on its own.
        </p>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bulk-contracts-chain"
            className="text-sm font-medium text-foreground"
          >
            Chain
          </label>
          <Select value={effectiveDefault} onValueChange={setDefaultChain}>
            <SelectTrigger id="bulk-contracts-chain" className="w-full sm:w-60">
              <SelectValue placeholder="Select a chain" />
            </SelectTrigger>
            <SelectContent>
              {chains.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Applied to any line without its own <code>address,chain</code>.
          </p>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          spellCheck={false}
          placeholder={"0xabc…def\n0x123…456,base-mainnet"}
          className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
          aria-label="Contract addresses"
        />

        <p className="text-xs text-muted-foreground">
          {parsed.rows.length} valid contract
          {parsed.rows.length === 1 ? "" : "s"}
          {parsed.skipped > 0
            ? ` · ${parsed.skipped} line${parsed.skipped === 1 ? "" : "s"} skipped (not a valid address)`
            : ""}
        </p>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={() => importMutation.mutate()}
          disabled={
            parsed.rows.length === 0 ||
            !effectiveDefault ||
            importMutation.isPending
          }
        >
          {importMutation.isPending
            ? "Importing…"
            : `Import ${parsed.rows.length || ""} & sync`}
        </Button>
      </DialogFooter>
    </>
  );
}
