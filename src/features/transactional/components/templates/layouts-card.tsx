"use client";

import { Add01Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { LayoutDialog } from "./layout-dialog";
import type { EmailLayout } from "@/transactional/contracts";
import { useLayouts } from "@/transactional/hooks/use-layouts";
import type { Capability } from "@/transactional/utils/capabilities";

const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";

export interface LayoutsCardProps {
  available: Capability;
}

/**
 * Layouts (draft T3): shared HTML kept in one place. Until the backend serves
 * them the card says so and offers nothing that would fail.
 */
export function LayoutsCard({ available }: LayoutsCardProps) {
  const [open, setOpen] = useState<EmailLayout | "new" | null>(null);
  const served = available === "available";
  const query = useLayouts(served);
  const layouts = query.data ?? [];

  let body: React.ReactNode;
  if (available === "checking" || (served && query.isPending)) {
    body = <Skeleton className="h-10 w-full rounded-lg" aria-hidden="true" />;
  } else if (!served) {
    body = (
      <p className="text-[12.5px] text-ink-tertiary">
        Not available on this workspace yet. Until it is, a template sends its
        HTML as it is.
      </p>
    );
  } else if (query.isError) {
    body = (
      <p className="text-[12.5px] text-ink-tertiary">
        Couldn&apos;t load layouts.{" "}
        <button
          type="button"
          className="text-link underline-offset-2 hover:underline"
          onClick={() => query.refetch()}
        >
          Retry
        </button>
      </p>
    );
  } else if (layouts.length === 0) {
    body = (
      <p className="text-[12.5px] text-ink-tertiary">
        No layouts yet. Templates without one send their HTML as it is.
      </p>
    );
  } else {
    body = (
      <ul className="divide-y divide-line-subtle">
        {layouts.map((l) => (
          <li key={l.id} className="flex items-center gap-3 py-2.5 text-[13px]">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium text-foreground">
                {l.name}
              </span>
              <span className="truncate font-mono text-[11.5px] text-ink-tertiary">
                {l.id}
              </span>
            </span>
            <span className="text-ink-tertiary">
              {l.used_by
                ? `Used by ${l.used_by} template${l.used_by === 1 ? "" : "s"}`
                : "Not used yet"}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setOpen(l)}>
              Edit
            </Button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className={CARD} aria-labelledby="tx-layouts-title">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2
            id="tx-layouts-title"
            className="text-sm font-semibold text-foreground"
          >
            Layouts
          </h2>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-tertiary">
            Shared HTML around a template&apos;s HTML part: your header, colours
            and spacing, kept in one place.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!served}
          onClick={() => setOpen("new")}
        >
          <Icon icon={Add01Icon} className="size-4" />
          New layout
        </Button>
      </div>
      {body}
      {served ? (
        <LayoutDialog layout={open} onClose={() => setOpen(null)} />
      ) : null}
    </section>
  );
}
