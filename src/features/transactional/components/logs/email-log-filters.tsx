"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { EmailStatus } from "@/transactional/contracts";
import {
  EMAIL_STATUSES,
  type EmailLogFilterInput,
  emailStatusBadge,
  EMPTY_FILTERS,
  hasFilters,
} from "@/transactional/utils/email-log";

/** Radix Select cannot hold an empty value, so "any" is its own item. */
const ANY = "any";

const LABEL = "text-[11.5px] font-medium text-ink-tertiary";

export interface EmailLogFiltersProps {
  value: EmailLogFilterInput;
  onChange: (next: EmailLogFilterInput) => void;
  /** Shown once `GET /emails?template=` is served (draft T4); null hides it. */
  templates?: { id: string; name: string }[] | null;
}

/**
 * Status, template, a date range and a wallet. Live or Test is the page's
 * switch, not a filter here. The wallet is typed, so it
 * applies after a pause rather than on every keystroke (one request per
 * thought, not per character).
 */
export function EmailLogFilters({
  value,
  onChange,
  templates = null,
}: EmailLogFiltersProps) {
  const [wallet, setWallet] = useState(value.wallet);

  // Follow a reset from outside ("Clear filters").
  useEffect(() => setWallet(value.wallet), [value.wallet]);

  useEffect(() => {
    if (wallet === value.wallet) return;
    const t = setTimeout(() => onChange({ ...value, wallet }), 400);
    return () => clearTimeout(t);
  }, [wallet, value, onChange]);

  return (
    <div className="mb-3 flex shrink-0 flex-wrap items-end gap-2.5">
      <label className="flex flex-col gap-1">
        <span className={LABEL}>Status</span>
        <Select
          value={value.status || ANY}
          onValueChange={(v) =>
            onChange({ ...value, status: v === ANY ? "" : (v as EmailStatus) })
          }
        >
          <SelectTrigger className="h-8 w-40 text-xs" aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any status</SelectItem>
            {EMAIL_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {emailStatusBadge(s).label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>

      {templates ? (
        <label className="flex flex-col gap-1">
          <span className={LABEL}>Template</span>
          <Select
            value={value.template || ANY}
            onValueChange={(v) =>
              onChange({ ...value, template: v === ANY ? "" : v })
            }
          >
            <SelectTrigger className="h-8 w-44 text-xs" aria-label="Template">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any template</SelectItem>
              {templates.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      ) : null}

      <label className="flex flex-col gap-1">
        <span className={LABEL}>From</span>
        <Input
          type="date"
          aria-label="Sent from"
          className="h-8 w-36 text-xs"
          value={value.from}
          max={value.to || undefined}
          onChange={(e) => onChange({ ...value, from: e.target.value })}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className={LABEL}>To</span>
        <Input
          type="date"
          aria-label="Sent until"
          className="h-8 w-36 text-xs"
          value={value.to}
          min={value.from || undefined}
          onChange={(e) => onChange({ ...value, to: e.target.value })}
        />
      </label>

      <label className="flex min-w-48 flex-1 flex-col gap-1">
        <span className={LABEL}>Wallet</span>
        <Input
          aria-label="Wallet"
          placeholder="0x… or a Solana address"
          className="h-8 font-mono text-xs"
          spellCheck={false}
          autoComplete="off"
          value={wallet}
          onChange={(e) => setWallet(e.target.value)}
        />
      </label>

      {hasFilters(value) ? (
        <Button
          variant="ghost"
          size="sm"
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
        >
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
