import { memo } from "react";

import { ChainLogo } from "@/components/common";
import { CopyButton } from "@/components/common/copy-button";

import type {
  AudienceProfileContractActivity,
  AudienceProfileContractActivityResponse,
} from "@/audience/audience.service";
import { CubeIcon } from "@/audience/components/profile-detail/profile-detail-icons";
import {
  formatDateTime,
  formatRelativeTime,
  shortenWallet,
} from "@/audience/utils";
import { formatUsd } from "@/audience/utils/profile-detail-format";

interface ContractActivityRowProps {
  item: AudienceProfileContractActivity;
}

const ContractActivityRow = memo(function ContractActivityRow({
  item: cl,
}: ContractActivityRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-1.5">
          {cl.chain ? <ChainLogo chain={cl.chain} size={14} /> : null}
          <span className="truncate font-medium text-foreground">
            {cl.contractName?.length
              ? cl.contractName
              : shortenWallet(cl.contractAddress)}
          </span>
          {cl.label?.length ? (
            <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-link ring-1 ring-primary/20">
              {cl.label}
            </span>
          ) : null}
        </div>
        <div className="mt-0.5 flex items-center gap-1">
          <code
            className="font-mono text-xs text-muted-foreground"
            title={cl.contractAddress}
          >
            {shortenWallet(cl.contractAddress)}
          </code>
          <CopyButton
            value={cl.contractAddress}
            label="Copy contract address"
          />
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-medium text-foreground">
          {typeof cl.txCount === "number"
            ? `${cl.txCount.toLocaleString()} ${cl.txCount === 1 ? "interaction" : "interactions"}`
            : "-"}
        </p>
        {typeof cl.volumeUsd === "number" ? (
          <p className="text-xs text-muted-foreground">
            {formatUsd(cl.volumeUsd)}
          </p>
        ) : null}
        {cl.lastInteractionAt ? (
          <p
            className="text-xs text-muted-foreground"
            title={formatDateTime(cl.lastInteractionAt)}
          >
            {formatRelativeTime(cl.lastInteractionAt)}
          </p>
        ) : null}
      </div>
    </div>
  );
});

interface ContractActivityCardProps {
  isLoading: boolean;
  data: AudienceProfileContractActivityResponse | undefined;
}

export const ContractActivityCard = memo(function ContractActivityCard({
  isLoading,
  data,
}: ContractActivityCardProps) {
  const items = data?.items ?? [];
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-1 flex items-center gap-2">
        <CubeIcon className="h-5 w-5 text-primary" aria-hidden="true" />
        <h3 className="text-sm font-medium text-foreground">
          Contract Activity
        </h3>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        Contracts this wallet has interacted with on tracked chains.
      </p>
      <div className="space-y-3">
        {isLoading ? (
          <>
            <div className="h-9 w-full rounded skeleton-wave" />
            <div className="h-9 w-full rounded skeleton-wave" />
            <div className="h-9 w-2/3 rounded skeleton-wave" />
          </>
        ) : items.length > 0 ? (
          <>
            {items.map((cl) => (
              <ContractActivityRow key={cl.contractAddress} item={cl} />
            ))}
            {data?.refreshedAt ? (
              <p className="pt-1 text-xs text-muted-foreground">
                Updated {formatDateTime(data.refreshedAt)}
              </p>
            ) : null}
          </>
        ) : (
          <div className="text-sm text-muted-foreground">
            No contract activity recorded yet
          </div>
        )}
      </div>
    </div>
  );
});
