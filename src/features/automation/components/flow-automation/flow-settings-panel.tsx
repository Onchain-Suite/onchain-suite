"use client";

import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { useMemo, useState } from "react";

import { isJsonObject } from "@/lib/utils";

import { PropertySelect, type PropertySelectOption } from "./property-select";
import { ExitRulesSection } from "./settings/exit-rules-section";
import { FlowToggle } from "./settings/flow-toggle";
import { GoalSection } from "./settings/goal-section";
import { LegacyGoalSection } from "./settings/legacy-goal-section";
import { useConditionCatalog } from "@/features/automation/hooks/use-condition-catalog";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";
import {
  exitRuleIssuesOf,
  goalIssuesOf,
} from "@/features/automation/utils/conditions/condition-issues";
import {
  readExitRules,
  readGoal,
} from "@/features/automation/utils/conditions/goal-settings";
import {
  reentryConfigToUi,
  reentryUiToConfig,
} from "@/features/automation/utils/reentry";

const REENTRY_OPTIONS: PropertySelectOption[] = [
  { value: "once", label: "Never re-enter" },
  { value: "daily", label: "Once per day" },
  { value: "weekly", label: "Once per week" },
  { value: "always", label: "Always" },
];

/**
 * Right-panel flow-level guardrails, shown when no node is selected. Controlled
 * by the parent's `flowSettings` (persisted in the graph's `settings` and read
 * by the runtime) — re-entry policy (onchain-backend #307) + per-contact
 * frequency cap (#309). Only guardrails the runtime actually enforces are shown.
 */
export function FlowSettingsPanel({
  value,
  onChange,
  className,
  triggerEventType,
  issues,
}: {
  value: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  /**
   * The event that STARTS this flow, so the goal picker can warn when the two
   * match. Conversions are recorded in the same ingest that creates the
   * enrolment, so a goal equal to its own trigger converts every enrolment the
   * instant it begins — a 100% rate that measures nothing.
   */
  triggerEventType?: string;
  /** Root class override so the panel works both as the desktop column and
   *  inside the mobile bottom sheet. */
  className?: string;
  /** The builder's current issues; the goal and exit-rule ones show inline. */
  issues?: readonly BuilderIssue[];
}) {
  const catalog = useConditionCatalog();
  const goalIssues = useMemo(() => goalIssuesOf(issues ?? []), [issues]);
  const exitIssues = useMemo(() => exitRuleIssuesOf(issues ?? []), [issues]);
  // Goals on contact conditions, and exit rules, need a v2.5 backend. An
  // older one only converts `{ event, windowDays }`, so it keeps that picker,
  // unless this journey already has a goal or exit rule in the new shape.
  const conditions =
    catalog.supportsConditions ||
    readExitRules(value).length > 0 ||
    readGoal(value)?.legacy === false;
  const reentryUi = reentryConfigToUi(value.reentry);
  const freq = isJsonObject(value.frequencyCap)
    ? (value.frequencyCap as Record<string, unknown>)
    : null;
  const freqOn = !!freq && Number(freq.maxPerContact) > 0;

  const setReentry = (ui: string) =>
    onChange({ ...value, reentry: reentryUiToConfig(ui) });
  const setFreq = (on: boolean) => {
    if (on) {
      onChange({
        ...value,
        frequencyCap: { maxPerContact: 1, windowHours: 10 },
      });
    } else {
      const next = { ...value };
      delete next.frequencyCap;
      onChange(next);
    }
  };
  // Collapsible: on desktop (no override className) the whole column narrows to
  // a thin rail when collapsed, so the ReactFlow canvas reclaims the ~290px.
  // Defaults open. On mobile (className passed) it just folds the body away.
  const [collapsed, setCollapsed] = useState(false);
  const railed = collapsed && className === undefined;

  return (
    <div
      className={
        className ??
        `hidden shrink-0 overflow-y-auto rounded-xl border border-border bg-card transition-[width,padding] duration-200 md:block ${
          collapsed ? "w-12 p-2" : "w-[344px] p-6"
        }`
      }
    >
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Expand flow settings" : undefined}
        title={railed ? "Flow settings" : undefined}
        className={`flex w-full items-center gap-3 text-left ${
          railed ? "justify-center" : "justify-between"
        }`}
      >
        {railed ? null : (
          <h3 className="font-semibold tracking-tight text-foreground">
            Flow settings
          </h3>
        )}
        <ChevronDownIcon
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
            collapsed ? "-rotate-90" : ""
          }`}
        />
      </button>
      {collapsed ? null : (
        <>
          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">Re-entry</span>
              <PropertySelect
                value={reentryUi}
                onChange={setReentry}
                className="w-40"
                options={REENTRY_OPTIONS}
              />
            </div>
            <FlowToggle
              label="Max 1 message / 10h"
              checked={freqOn}
              onChange={setFreq}
            />
          </div>

          <div className="mt-7 space-y-6 border-t border-border pt-5">
            {conditions ? (
              <>
                <GoalSection
                  settings={value}
                  onChange={onChange}
                  catalog={catalog}
                  issues={goalIssues}
                  triggerEventType={triggerEventType}
                />
                <ExitRulesSection
                  settings={value}
                  onChange={onChange}
                  catalog={catalog}
                  issues={exitIssues}
                />
              </>
            ) : (
              <LegacyGoalSection
                settings={value}
                onChange={onChange}
                triggerEventType={triggerEventType}
              />
            )}
          </div>

          <p className="mt-6 text-xs leading-5 text-muted-foreground">
            Re-entry limits how often a contact can start this flow; the cap
            limits how many messages it sends one contact per window; the goal
            measures whether it worked, and the goal and exit rules decide who
            leaves early. Select a node to configure it.
          </p>
        </>
      )}
    </div>
  );
}
