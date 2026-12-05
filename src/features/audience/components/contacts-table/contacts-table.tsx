"use client";

import {
  AtSymbolIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
  ClipboardDocumentIcon,
  DevicePhoneMobileIcon,
  EnvelopeIcon,
  InformationCircleIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";

import { cn } from "@/lib/utils";

import type { WalletOnchainSummaryMap } from "../../audience.service";
import type { ContactFieldDefinition } from "../../contracts/contact-fields";
import { formatAsOf, formatUsd } from "../../utils";
import type { ContactRow } from "../../utils/contact-row";
import { ChannelIcons } from "../channel-icons";
import { ContactFieldValueText } from "../fields/contact-field-value";
import {
  AppIconCluster,
  ChainIconCluster,
  TokenIconCluster,
} from "../icon-cluster";

function ReachTile({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground"
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

/**
 * The Contacts tab table: one page of contacts. Selection, sort and the
 * copied-wallet flash are owned by the page; this only renders them.
 * `fieldColumns` are the org's contact fields marked "show in table",
 * appended after the built-in columns. They are not sortable: the backend
 * cannot sort by them yet, and sorting one page client-side would lie.
 */
export function ContactsTable({
  rows,
  selectedIds,
  sortDir,
  copiedId,
  walletOnchain,
  cycleNetWorthSort,
  openContact,
  toggleOne,
  copyWallet,
  fieldColumns,
}: {
  rows: ContactRow[];
  selectedIds: string[];
  sortDir: "asc" | "desc" | null;
  copiedId: string | null;
  walletOnchain: WalletOnchainSummaryMap;
  cycleNetWorthSort: () => void;
  openContact: (id: string) => void;
  toggleOne: (id: string) => void;
  copyWallet: (row: ContactRow) => void;
  fieldColumns: ContactFieldDefinition[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1120px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs tracking-wide text-muted-foreground uppercase">
            <th className="py-3 pr-4 font-medium">Contact</th>
            <th className="px-4 py-3 font-medium">Reachable via</th>
            <th className="px-4 py-3 font-medium">Email</th>
            <th className="px-4 py-3 text-right font-medium whitespace-nowrap">
              <button
                type="button"
                onClick={cycleNetWorthSort}
                aria-label={
                  sortDir === "desc"
                    ? "Sorted by portfolio value, highest first. Sort lowest first"
                    : sortDir === "asc"
                      ? "Sorted by portfolio value, lowest first. Clear sort"
                      : "Sort by portfolio value"
                }
                title="Portfolio value: what the wallet holds in USD at its last enrichment. Not estimated lifetime value. * means partial: a chain's data was older than 90 days. A dash means it has not been enriched yet. Click to sort."
                className={cn(
                  "ml-auto inline-flex items-center gap-1 transition-colors hover:text-foreground",
                  sortDir && "text-foreground"
                )}
              >
                Portfolio
                {sortDir === "desc" ? (
                  <ChevronDownIcon className="size-3.5" aria-hidden="true" />
                ) : sortDir === "asc" ? (
                  <ChevronUpIcon className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChevronUpDownIcon
                    className="size-3.5 opacity-50"
                    aria-hidden="true"
                  />
                )}
              </button>
            </th>
            <th className="px-4 py-3 font-medium">
              <span
                className="inline-flex cursor-help items-center gap-1"
                title="The chains each wallet has on-chain activity on: the tracked contracts it holds plus its DeFi positions. A dash means no on-chain activity has been synced or enriched yet."
              >
                Chains
                <InformationCircleIcon
                  className="size-3.5 opacity-60"
                  aria-hidden="true"
                />
              </span>
            </th>
            <th className="px-4 py-3 font-medium">
              <span
                className="inline-flex cursor-help items-center gap-1"
                title="The DeFi protocols each wallet holds positions in: e.g. Aave, Uniswap. A dash means no protocol positions have been enriched yet."
              >
                Apps
                <InformationCircleIcon
                  className="size-3.5 opacity-60"
                  aria-hidden="true"
                />
              </span>
            </th>
            <th className="px-4 py-3 font-medium">
              <span
                className="inline-flex cursor-help items-center gap-1"
                title="The tokens each wallet holds, most valuable first: e.g. ETH, USDC. A dash means no token holdings have been enriched yet."
              >
                Tokens
                <InformationCircleIcon
                  className="size-3.5 opacity-60"
                  aria-hidden="true"
                />
              </span>
            </th>
            <th className="px-4 py-3 text-right font-medium whitespace-nowrap">
              Last active
            </th>
            {fieldColumns.map((f) => (
              <th
                key={f.id}
                scope="col"
                title={f.description ?? undefined}
                className={cn(
                  "px-4 py-3 font-medium whitespace-nowrap",
                  f.type === "number" && "text-right"
                )}
              >
                {f.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const selected = selectedIds.includes(row.id);
            return (
              <tr
                key={row.id}
                role="button"
                tabIndex={0}
                onClick={() => openContact(row.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") openContact(row.id);
                }}
                className={cn(
                  "group/row cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none",
                  selected && "bg-primary/[0.04]"
                )}
              >
                <td className="py-3.5 pr-4">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleOne(row.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${row.displayName}`}
                      className={cn(
                        "size-4 shrink-0 cursor-pointer rounded border-border accent-primary transition-opacity",
                        selected
                          ? "opacity-100"
                          : "opacity-0 group-hover/row:opacity-100"
                      )}
                    />
                    <span className="flex min-w-0 items-center gap-2 text-left">
                      {row.hasNamedIdentity ? (
                        <>
                          <span className="font-medium text-foreground">
                            {row.displayName}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {row.walletShort}
                          </span>
                        </>
                      ) : row.walletFull ? (
                        <span className="font-mono text-foreground">
                          {row.walletShort}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <EnvelopeIcon className="size-4" aria-hidden="true" />
                          No wallet
                        </span>
                      )}
                    </span>
                    <ChannelIcons socials={row.socials} />
                    {row.walletFull ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyWallet(row);
                        }}
                        aria-label="Copy wallet address"
                        className="text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {copiedId === row.id ? (
                          <CheckIcon className="size-3.5" />
                        ) : (
                          <ClipboardDocumentIcon className="size-3.5" />
                        )}
                      </button>
                    ) : null}
                    {row.walletFull && row.chain ? (
                      <ChainIconCluster
                        chains={[row.chain]}
                        max={1}
                        className="shrink-0"
                      />
                    ) : null}
                    {row.walletFull && row.verified ? (
                      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                        ZK
                      </span>
                    ) : !row.walletFull ? (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        Email only
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-1.5">
                    {row.reach.email ? (
                      <ReachTile>
                        <EnvelopeIcon className="size-4" />
                      </ReachTile>
                    ) : null}
                    {row.reach.push ? (
                      <ReachTile>
                        <DevicePhoneMobileIcon className="size-4" />
                      </ReachTile>
                    ) : null}
                    {row.reach.x ? (
                      <ReachTile>
                        <AtSymbolIcon className="size-4" />
                      </ReachTile>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  {row.email ? (
                    <span
                      className="block max-w-[240px] truncate font-mono text-xs text-foreground"
                      title={row.email}
                    >
                      {row.email}
                    </span>
                  ) : row.walletFull && (row.reach.email || row.verified) ? (
                    <span
                      className="inline-flex items-center gap-1 text-muted-foreground"
                      title="Email resolved from a zero-knowledge form proof - the address is never exposed"
                    >
                      <ShieldCheckIcon
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                      ZK-verified
                    </span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums text-foreground">
                  <PortfolioValue row={row} />
                </td>
                <td className="px-4 py-3.5">
                  {row.walletFull ? (
                    <ChainIconCluster
                      chains={
                        walletOnchain[row.walletFull.toLowerCase()]?.chains ??
                        []
                      }
                    />
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </td>
                <td className="px-4 py-3.5">
                  {row.walletFull ? (
                    <AppIconCluster
                      protocols={
                        walletOnchain[row.walletFull.toLowerCase()]
                          ?.protocols ?? []
                      }
                      chips={
                        walletOnchain[row.walletFull.toLowerCase()]
                          ?.protocolChips
                      }
                    />
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </td>
                <td className="px-4 py-3.5">
                  {row.walletFull ? (
                    <TokenIconCluster
                      tokens={
                        walletOnchain[row.walletFull.toLowerCase()]?.tokens ??
                        []
                      }
                    />
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap text-muted-foreground">
                  {row.lastActive ?? "-"}
                </td>
                {fieldColumns.map((f) => (
                  <td
                    key={f.id}
                    className={cn(
                      "px-4 py-3.5 whitespace-nowrap",
                      f.type === "number" && "text-right"
                    )}
                  >
                    <ContactFieldValueText
                      type={f.type}
                      value={row.fields[f.key]}
                    />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * On-chain portfolio value (what the wallet holds), not est. LTV. Marked when
 * the figure is partial (a chain's data was older than the window and left
 * out), with when it is as of in the tooltip.
 */
function PortfolioValue({ row }: { row: ContactRow }) {
  if (typeof row.portfolioUsd !== "number") {
    return <span className="text-muted-foreground">-</span>;
  }
  const asOf = formatAsOf(row.onchainAsOf);
  const title = [
    "Portfolio value",
    asOf,
    row.onchainPartial
      ? "partial: some chains have data older than 90 days"
      : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <span title={title}>
      {formatUsd(row.portfolioUsd)}
      {row.onchainPartial ? (
        <span className="ms-0.5 text-muted-foreground" aria-label="partial">
          *
        </span>
      ) : null}
    </span>
  );
}
