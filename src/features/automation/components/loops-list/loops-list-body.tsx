"use client";

import { RepeatIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";

import { EmptyState } from "@/components/common";
import { TableSkeleton } from "@/components/page/page-skeleton";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { DeleteLoopDialog } from "../delete-loop-dialog";
import { LoopsLoadError } from "../loops-load-error";
import { LoopsTable } from "../loops-table";
import { useDuplicateLoop } from "@/automation/hooks/use-duplicate-loop";
import { useLoopsList } from "@/automation/hooks/use-loops-list";
import { useStepBackEmptyPage } from "@/automation/hooks/use-step-back-empty-page";
import type { LoopRow } from "@/automation/utils/loop-rows";

/** The page of Loops: skeleton, load error, table or "No Loops match". */
export function LoopsListBody() {
  const list = useLoopsList(true);
  useStepBackEmptyPage(list.emptyLaterPage);
  const { duplicate, duplicatingId } = useDuplicateLoop();
  const [pendingDelete, setPendingDelete] = useState<LoopRow | null>(null);
  const onDuplicate = useStableCallback((row: LoopRow) => duplicate(row.id));

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-line-subtle bg-card">
        {list.isLoading ? (
          <TableSkeleton rows={5} />
        ) : list.isError && list.rows.length === 0 ? (
          <LoopsLoadError error={list.error} onRetry={() => list.refetch()} />
        ) : list.rows.length > 0 ? (
          <LoopsTable
            rows={list.rows}
            onDuplicate={onDuplicate}
            onDelete={setPendingDelete}
            duplicatingId={duplicatingId}
          />
        ) : (
          <EmptyState
            icon={RepeatIcon}
            title="No Loops match"
            description="Try a different search, or switch to All."
          />
        )}
      </div>
      <DeleteLoopDialog
        pendingDelete={pendingDelete}
        setPendingDelete={setPendingDelete}
      />
    </>
  );
}
