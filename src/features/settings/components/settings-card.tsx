"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";
import { type ReactNode } from "react";

import { hugeicon } from "@/components/common";

import { cn } from "@/lib/utils";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

/**
 * Flat "reference-match" settings card: a bordered surface with a header row
 * (title + description on the left, an optional action on the right), then an
 * optional divided body. Non-collapsible on purpose - the reference lays every
 * section out flat, unlike the collapsible {@link SettingsSectionCard}.
 */
interface SettingsCardProps {
  title: string;
  description?: string;
  /** Right-aligned control in the header (Edit / Add / Manage buttons). */
  action?: ReactNode;
  children?: ReactNode;
  /** DOM id so a deep link can scroll to this section. */
  id?: string;
  className?: string;
  bodyClassName?: string;
  /**
   * Exclude this card from Databuddy session replay (`data-replay-block`). Set
   * it on any card that shows personal data - account details, payment info -
   * so the whole card is left out of recordings.
   */
  replayBlock?: boolean;
}

export function SettingsCard({
  title,
  description,
  action,
  children,
  id,
  className,
  bodyClassName,
  replayBlock,
}: SettingsCardProps) {
  return (
    <section
      id={id}
      data-replay-block={replayBlock ? "" : undefined}
      className={cn(
        "rounded-2xl border border-border/60 bg-card/60 shadow-sm",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {children !== null && children !== undefined ? (
        <div
          className={cn(
            "border-t border-border/50 px-5 py-5 sm:px-6",
            bodyClassName
          )}
        >
          {children}
        </div>
      ) : null}
    </section>
  );
}

export interface DefinitionGridProps {
  items: { label: string; value: ReactNode }[];
  className?: string;
}

/** Read-only label/value grid used across the reference cards. */
export function DefinitionGrid({ items, className }: DefinitionGridProps) {
  return (
    <dl className={cn("grid gap-x-8 gap-y-6 sm:grid-cols-2", className)}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {item.label}
          </dt>
          <dd className="mt-1.5 break-words text-sm text-foreground">
            {item.value ?? <span className="text-muted-foreground">-</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface SettingsStepperProps {
  steps: string[];
  current: number;
  className?: string;
}

/**
 * Three-step progress rail ("Add DNS records → We check → Verified"). `current`
 * is the 0-based index of the active step; earlier steps render as complete.
 */
export function SettingsStepper({
  steps,
  current,
  className,
}: SettingsStepperProps) {
  return (
    <ol className={cn("flex items-center gap-x-2", className)}>
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className="flex min-w-0 items-center gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                  done
                    ? "border-primary bg-primary text-primary-foreground"
                    : active
                      ? "border-primary/60 bg-primary/15 text-link"
                      : "border-border text-muted-foreground"
                )}
              >
                {done ? (
                  <CheckIcon aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "truncate text-sm",
                  done || active
                    ? "font-medium text-foreground"
                    : "text-muted-foreground"
                )}
              >
                {label}
              </span>
            </div>
            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className="bg-border h-px w-4 shrink-0"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export interface StatusPillProps {
  tone?: "success" | "pending" | "danger" | "neutral";
  children: ReactNode;
}

/** Compact status pill in the reference's green/amber/neutral tones. */
export function StatusPill({ tone = "neutral", children }: StatusPillProps) {
  const toneClass =
    tone === "success"
      ? "bg-success-bg text-success ring-success/20"
      : tone === "pending"
        ? "bg-warning-bg text-warning ring-warning/20"
        : tone === "danger"
          ? "bg-error-bg text-error ring-error/20"
          : "bg-muted text-muted-foreground ring-border";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        toneClass
      )}
    >
      {tone === "success" ? (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-success"
        />
      ) : null}
      {children}
    </span>
  );
}

export interface StatTileProps {
  label: string;
  children: ReactNode;
  className?: string;
}

/** Labeled tile (Plan / Price / Billing / Status) used on the billing summary. */
export function StatTile({ label, children, className }: StatTileProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/60 bg-background/40 px-4 py-3.5",
        className
      )}
    >
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1.5 text-sm font-medium text-foreground">
        {children}
      </div>
    </div>
  );
}

export interface UsageMeterProps {
  label: string;
  used: number;
  limit: number;
  format?: (n: number) => string;
}

/** Usage bar with a "used / limit" caption, formatted numbers optional. */
export function UsageMeter({
  label,
  used,
  limit,
  format = (n: number) => n.toLocaleString(),
}: UsageMeterProps) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const near = pct >= 90;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-sm text-muted-foreground">{label}</span>
        <span className="shrink-0 text-sm tabular-nums text-foreground">
          <span className="font-semibold">{format(used)}</span>
          <span className="text-muted-foreground"> / {format(limit)}</span>
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            near ? "bg-warning" : "bg-primary"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
