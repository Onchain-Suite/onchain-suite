"use client";

import { SlidersHorizontalIcon } from "@hugeicons/core-free-icons";
import { useMemo } from "react";

import { hugeicon } from "@/components/common";

import { isJsonObject } from "@/lib/utils";

import type { PropertySelectOption } from "./property-select";
import { ExitRulesSection } from "./settings/exit-rules-section";
import { GoalSection } from "./settings/goal-section";
import { PanelHead, Toggle } from "./step-panel/panel-ui";
import { PickField } from "./step-panel/pick-field";
import { UnengagedSetting } from "./unengaged-setting";
import { useConditionCatalog } from "@/automation/hooks/use-condition-catalog";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import {
  exitRuleIssuesOf,
  goalIssuesOf,
} from "@/automation/utils/conditions/condition-issues";
import {
  reentryConfigToUi,
  reentryUiToConfig,
} from "@/automation/utils/reentry";

const AdjustmentsHorizontalIcon = hugeicon(
  SlidersHorizontalIcon,
  "AdjustmentsHorizontalIcon"
);

const REENTRY_OPTIONS: PropertySelectOption[] = [
  { value: "once", label: "No, once only" },
  { value: "daily", label: "Yes, once a day at most" },
  { value: "weekly", label: "Yes, once a week at most" },
  { value: "always", label: "Yes, every time" },
];

export interface FlowSettingsPanelProps {
  /** The saved automation's id; undefined for a new, unsaved one. */
  automationId?: string;
  value: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  /**
   * The event that STARTS this flow, so the goal picker can warn when the two
   * match. Conversions are recorded in the same ingest that creates the
   * enrolment, so a goal equal to its own trigger converts every enrolment the
   * instant it begins: a 100% rate that measures nothing.
   */
  triggerEventType?: string;
  /** Root class override so the panel works both as the desktop column and
   *  inside the mobile bottom sheet. */
  className?: string;
  /** The builder's current issues; the goal/exit-rule ones are shown inline. */
  issues?: readonly BuilderIssue[];
}

/**
 * Right-panel flow-level guardrails, shown when no node is selected. Controlled
 * by the parent's `flowSettings` (persisted in the graph's `settings` and read
 * by the runtime): re-entry policy (onchain-backend #307) + per-contact
 * frequency cap (#309), and the journey goal and exit rules. Only guardrails
 * the runtime actually enforces are shown.
 */
export function FlowSettingsPanel({
  value,
  onChange,
  className,
  triggerEventType,
  automationId,
  issues,
}: FlowSettingsPanelProps) {
  const catalog = useConditionCatalog();
  const goalIssues = useMemo(() => goalIssuesOf(issues ?? []), [issues]);
  const exitIssues = useMemo(() => exitRuleIssuesOf(issues ?? []), [issues]);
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
  return (
    <div className={className ?? "abp"}>
      <PanelHead
        icon={<AdjustmentsHorizontalIcon aria-hidden="true" />}
        eyebrow="Automation"
        title="Settings"
      />
      <PickField
        label="Can someone go through it again?"
        value={reentryUi}
        onChange={setReentry}
        options={REENTRY_OPTIONS}
      />
      <Toggle
        label="At most one message per 10 hours"
        checked={freqOn}
        onChange={setFreq}
      />

      <UnengagedSetting
        automationId={automationId}
        settings={value}
        onSettingsChange={onChange}
      />

      <div className="abp-sep" />

      <GoalSection
        settings={value}
        onChange={onChange}
        catalog={catalog}
        issues={goalIssues}
        triggerEventType={triggerEventType}
      />

      <div className="abp-sep" />

      <ExitRulesSection
        settings={value}
        onChange={onChange}
        catalog={catalog}
        issues={exitIssues}
      />

      <p className="abp-hint">
        The message cap counts every automation and campaign, so nobody hears
        from you three times in a morning. Click a step to change it.
      </p>
    </div>
  );
}
