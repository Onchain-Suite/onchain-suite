"use client";

import { Add01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";

import { useTransactionalPage } from "../shell/transactional-context";
import { NewTriggerDialog } from "./new-trigger-dialog";
import { SimulateTriggerDialog } from "./simulate-trigger-dialog";
import type { ChainTrigger, TemplateSummary } from "@/transactional/contracts";
import {
  useTriggerActions,
  useTriggers,
} from "@/transactional/hooks/use-triggers";
import type { Capability } from "@/transactional/utils/capabilities";
import { triggerCondition } from "@/transactional/utils/triggers";

const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";

export interface ChainTriggersCardProps {
  available: Capability;
  /** Published templates, the only ones a trigger can send. */
  published: TemplateSummary[];
}

/**
 * "From the chain" (draft T7): a template sent when an indexed contract
 * emits an event. Until the backend serves triggers the card explains the
 * feature and offers nothing that would fail.
 */
export function ChainTriggersCard({
  available,
  published,
}: ChainTriggersCardProps) {
  const served = available === "available";
  const query = useTriggers(served);
  const { setActive, remove } = useTriggerActions();
  const { setMode } = useTransactionalPage();
  const [creating, setCreating] = useState(false);
  const [simulating, setSimulating] = useState<ChainTrigger | null>(null);
  const names = useMemo(
    () => new Map(published.map((t) => [t.id, t.name])),
    [published]
  );
  const rows = query.data ?? [];

  let body: React.ReactNode;
  if (available === "checking" || (served && query.isPending)) {
    body = <Skeleton className="h-12 w-full rounded-lg" aria-hidden="true" />;
  } else if (!served) {
    body = (
      <p className="text-[12.5px] leading-relaxed text-ink-tertiary">
        Not available on this workspace yet. When it is, a deposit, a
        liquidation warning or a claim can send its receipt by itself, with the
        event&apos;s values in the template.
      </p>
    );
  } else if (query.isError) {
    body = (
      <p className="text-[12.5px] text-ink-tertiary">
        Couldn&apos;t load triggers.{" "}
        <button
          type="button"
          className="text-link underline-offset-2 hover:underline"
          onClick={() => query.refetch()}
        >
          Retry
        </button>
      </p>
    );
  } else if (!rows.length) {
    body = (
      <p className="text-[12.5px] text-ink-tertiary">
        No chain triggers yet.
        {published.length ? "" : " Publish a template first."}
      </p>
    );
  } else {
    body = (
      <ul className="divide-y divide-line-subtle">
        {rows.map((t) => (
          <li
            key={t.id}
            className="flex flex-wrap items-center gap-3 py-2.5 text-[13px]"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium text-foreground">
                {triggerCondition(t)}
              </span>
              <span className="truncate text-[12px] text-ink-tertiary">
                {t.contract_name} on {t.chain} · sends{" "}
                {names.get(t.template_id) ??
                  "a template that is no longer published"}
              </span>
            </span>
            <Button variant="ghost" size="sm" onClick={() => setSimulating(t)}>
              Simulate
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={remove.isPending}
              onClick={() => remove.mutate(t.id)}
            >
              Remove
            </Button>
            <Switch
              aria-label={t.active ? "Pause trigger" : "Resume trigger"}
              checked={t.active}
              onCheckedChange={(active) =>
                setActive.mutate({ id: t.id, active })
              }
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className={CARD} aria-labelledby="tx-chain-title">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2
            id="tx-chain-title"
            className="text-sm font-semibold text-foreground"
          >
            From the chain
          </h2>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-tertiary">
            Send a template when one of your contracts emits an event for a
            wallet. It waits for finality, sends once per event, and goes only
            to the email that wallet&apos;s owner shared with you.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!served}
          onClick={() => setCreating(true)}
        >
          <Icon icon={Add01Icon} className="size-4" />
          New trigger
        </Button>
      </div>
      {body}
      {served ? (
        <>
          <NewTriggerDialog
            open={creating}
            templates={published}
            onClose={() => setCreating(false)}
          />
          <SimulateTriggerDialog
            trigger={simulating}
            onClose={() => setSimulating(null)}
            onDone={() => setMode("test")}
          />
        </>
      ) : null}
    </section>
  );
}
