"use client";

import { useState } from "react";

import type { ConditionNode } from "@/automation/contracts";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import { nextDraftId } from "@/automation/utils/conditions/condition-draft";
import {
  freshExitRule,
  reconcileRuleKeys,
} from "@/automation/utils/conditions/exit-rules";
import {
  readExitRules,
  writeExitRules,
} from "@/automation/utils/conditions/goal-settings";

export interface UseExitRulesParams {
  settings: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  catalog: ConditionCatalog;
}

/**
 * The automation's exit rules, read from and written back to its settings,
 * with a stable key per rule for the list.
 */
export function useExitRules({
  settings,
  onChange,
  catalog,
}: UseExitRulesParams) {
  const rules = readExitRules(settings);
  const [keys, setKeys] = useState<readonly string[]>(() =>
    rules.map(() => nextDraftId())
  );
  const ruleKeys = reconcileRuleKeys(keys, rules.length, nextDraftId);
  if (ruleKeys !== keys) setKeys(ruleKeys);

  /** Replaces the rule at `index`; null removes it. */
  const setRule = (index: number, rule: ConditionNode | null) => {
    if (rule) {
      onChange(
        writeExitRules(
          settings,
          rules.map((r, i) => (i === index ? rule : r))
        )
      );
      return;
    }
    setKeys(ruleKeys.filter((_, i) => i !== index));
    onChange(
      writeExitRules(
        settings,
        rules.filter((_, i) => i !== index)
      )
    );
  };

  const addRule = () => {
    setKeys([...ruleKeys, nextDraftId()]);
    onChange(writeExitRules(settings, [...rules, freshExitRule(catalog)]));
  };

  return { rules, ruleKeys, setRule, addRule };
}
