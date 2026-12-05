"use client";

import {
  Copy01Icon,
  Delete02Icon,
  Mail01Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  SmartPhone01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { isJsonObject } from "@/lib/utils";

import { ListKindBadge } from "./list-kind-badge";
import type { AudienceSegment } from "@/audience/audience.service";
import { formatRelativeTime } from "@/audience/utils";
import { isRuleSegment } from "@/audience/utils/segment-rules";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ClipboardDocumentIcon = hugeicon(Copy01Icon, "ClipboardDocumentIcon");
const DevicePhoneMobileIcon = hugeicon(
  SmartPhone01Icon,
  "DevicePhoneMobileIcon"
);
const EllipsisHorizontalIcon = hugeicon(
  MoreHorizontalIcon,
  "EllipsisHorizontalIcon"
);
const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");
const TrashIcon = hugeicon(Delete02Icon, "TrashIcon");

interface ListMetaResult {
  source: string;
  reachable: string[];
}

/**
 * Read a list's display metadata (`source`/`reachableVia`), falling back to
 * sensible defaults. A list has no static/growing type: a list is just a list.
 */
function listMeta(seg: AudienceSegment): ListMetaResult {
  const sourceObj = isJsonObject(seg.source) ? seg.source : null;
  const source = isRuleSegment(seg)
    ? "Matches rules"
    : typeof seg.source === "string" && seg.source.trim().length > 0
      ? seg.source
      : sourceObj && typeof sourceObj.label === "string"
        ? sourceObj.label
        : "Manual";
  const reachable: string[] = Array.isArray(seg.reachableVia)
    ? [...seg.reachableVia]
    : ["email"];
  return { source, reachable };
}

export interface ListsTableProps {
  segments: AudienceSegment[];
  copiedId: string | null;
  onOpen: (seg: AudienceSegment) => void;
  onCopyId: (id: string) => void;
  onRename: (seg: AudienceSegment) => void;
  onDelete: (seg: AudienceSegment) => void;
}

/** One page of the Lists table: a row per list, with its row actions. */
export function ListsTable({
  segments,
  copiedId,
  onOpen,
  onCopyId,
  onRename,
  onDelete,
}: ListsTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-5 py-3 font-medium">List</th>
            <th className="px-4 py-3 font-medium">Source</th>
            <th className="px-4 py-3 font-medium">Reachable via</th>
            <th className="px-4 py-3 text-right font-medium">Contacts</th>
            <th className="px-4 py-3 font-medium">Updated</th>
            <th className="w-8 py-3" aria-hidden="true" />
          </tr>
        </thead>
        <tbody>
          {segments.map((seg) => {
            const meta = listMeta(seg);
            return (
              <tr
                key={seg.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpen(seg)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onOpen(seg);
                }}
                className="cursor-pointer border-b border-border outline-none last:border-0 hover:bg-muted/40 focus-visible:bg-muted/40"
              >
                <td className="px-5 py-4 font-medium text-foreground">
                  {seg.name}
                  <ListKindBadge segment={seg} />
                </td>
                <td className="px-4 py-4 text-muted-foreground">
                  {meta.source}
                </td>
                <td className="px-4 py-4">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    {meta.reachable.includes("email") ? (
                      <EnvelopeIcon className="size-4" aria-hidden="true" />
                    ) : null}
                    {meta.reachable.includes("push") ? (
                      <DevicePhoneMobileIcon
                        className="size-4"
                        aria-hidden="true"
                      />
                    ) : null}
                    {meta.reachable.length === 0 ? "-" : null}
                  </span>
                </td>
                <td className="px-4 py-4 text-right tabular-nums text-foreground">
                  {typeof seg.count === "number"
                    ? seg.count.toLocaleString()
                    : "-"}
                </td>
                <td className="px-4 py-4 whitespace-nowrap text-muted-foreground">
                  {seg.updatedAt ? formatRelativeTime(seg.updatedAt) : "-"}
                </td>
                <td className="py-4 pr-3 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Actions for ${seg.name}`}
                        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
                      >
                        <EllipsisHorizontalIcon
                          className="size-4"
                          aria-hidden="true"
                        />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenuItem
                        onSelect={(e) => {
                          e.preventDefault();
                          onCopyId(seg.id);
                        }}
                      >
                        {copiedId === seg.id ? (
                          <CheckIcon className="size-4" aria-hidden="true" />
                        ) : (
                          <ClipboardDocumentIcon
                            className="size-4"
                            aria-hidden="true"
                          />
                        )}
                        Copy list ID
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={(e) => {
                          e.preventDefault();
                          onRename(seg);
                        }}
                      >
                        <PencilSquareIcon
                          className="size-4"
                          aria-hidden="true"
                        />
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={(e) => {
                          e.preventDefault();
                          onDelete(seg);
                        }}
                      >
                        <TrashIcon className="size-4" aria-hidden="true" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
