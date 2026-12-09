"use client";

import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { memo } from "react";

import { Icon } from "@/components/common";

import { formatDateTime } from "@/lib/date";

import { ToneBadge } from "@/integrations/client";
import type { ChainTrigger, TemplateSummary } from "@/transactional/contracts";
import { TRANSACTIONAL_ROUTES } from "@/transactional/utils/routes";
import {
  formatLabel,
  NOTICE_LABEL,
  sentByLabel,
  type TemplateColumns,
  versionLabel,
} from "@/transactional/utils/template-table";

export const HEAD =
  "sticky top-0 z-[1] grid items-center gap-3.5 border-b border-line-subtle bg-sunken px-4 py-2.5 text-[11px] font-semibold tracking-[0.3px] text-ink-tertiary uppercase";
const ROW =
  "grid w-full items-center gap-3.5 border-b border-line-subtle px-4 py-3 text-left text-[13px] text-ink-secondary transition-colors hover:bg-tint-hover focus-visible:bg-tint-hover focus-visible:outline-none";

/** The grid for the columns this backend can fill (draft T1/T2 add three). */
export function gridFor(c: TemplateColumns): string {
  return [
    "minmax(180px,1.4fr)",
    c.notice ? "96px" : null,
    c.format ? "120px" : null,
    "minmax(160px,1.3fr)",
    "minmax(150px,1fr)",
    c.sent ? "96px" : null,
    "20px",
  ]
    .filter(Boolean)
    .join(" ");
}

export interface TemplateRowProps {
  t: TemplateSummary;
  columns: TemplateColumns;
  grid: React.CSSProperties;
  triggers: ChainTrigger[] | null;
}

export const TemplateRow = memo(function TemplateRow({
  t,
  columns,
  grid,
  triggers,
}: TemplateRowProps) {
  return (
    <Link
      href={TRANSACTIONAL_ROUTES.TEMPLATE(t.alias ?? t.id)}
      className={ROW}
      style={grid}
    >
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-foreground">{t.name}</span>
        <span className="truncate font-mono text-[11.5px] text-ink-tertiary">
          {t.alias ?? t.id}
        </span>
      </span>
      {columns.notice ? (
        <span>
          {t.notice ? (
            <ToneBadge tone={t.notice === "required" ? "info" : "neutral"}>
              {NOTICE_LABEL[t.notice]}
            </ToneBadge>
          ) : null}
        </span>
      ) : null}
      {columns.format ? <span>{formatLabel(t) ?? ""}</span> : null}
      <span className="truncate">{sentByLabel(t, triggers)}</span>
      <span
        title={
          t.updated_at ? `Edited ${formatDateTime(t.updated_at)}` : undefined
        }
      >
        {versionLabel(t)}
      </span>
      {columns.sent ? (
        <span className="text-right tabular-nums">
          {(t.sent_30d ?? 0).toLocaleString("en-US")}
        </span>
      ) : null}
      <Icon
        icon={ArrowRight01Icon}
        className="size-4 text-ink-tertiary"
        aria-hidden="true"
      />
    </Link>
  );
});
