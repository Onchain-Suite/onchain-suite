"use client";

import { useState } from "react";

import { PROPERTY_HINT_CLASS, PROPERTY_LABEL_CLASS } from "../property-select";
import {
  CONDITION_GROUP_CLASS,
  CONDITION_LINK_CLASS,
} from "@/features/automation/components/conditions/condition-classes";
import { ConditionEditor } from "@/features/automation/components/conditions/condition-editor";
import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import { RemoveRowButton } from "@/features/automation/components/conditions/remove-row-button";
import type { ConditionNode } from "@/features/automation/contracts/conditions";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";
import { nextDraftId } from "@/features/automation/utils/conditions/condition-draft";
import type { ExitRuleIssues } from "@/features/automation/utils/conditions/condition-issues";
import {
  MAX_EXIT_RULES,
  readExitRules,
  writeExitRules,
} from "@/features/automation/utils/conditions/goal-settings";

const freshRule = (catalog: ConditionCatalog): ConditionNode =>
  catalog.fields !== null && catalog.fields.length > 0
    ? { kind: "field", key: "", op: "eq" }
    : { kind: "event", event: "", op: "happened", since: "entry" };

/**
 * Exit rules: each one ends the journey for a contact the moment it is true.
 * Checked before every step, so "Remove the contact if..." is literal.
 */
export function ExitRulesSection({
  settings,
  onChange,
  catalog,
  issues,
}: {
  settings: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  catalog: ConditionCatalog;
  issues: ExitRuleIssues;
}) {
  const rules = readExitRules(settings);

  // Stable keys per rule, so removing one does not hand its editor (and the
  // half-typed rows in it) to the rule below.
  const [keys, setKeys] = useState<string[]>(() =>
    rules.map(() => nextDraftId())
  );
  let ruleKeys = keys;
  if (keys.length !== rules.length) {
    ruleKeys = rules.map((_, i) => keys[i] ?? nextDraftId());
    setKeys(ruleKeys);
  }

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

  return (
    <div className="space-y-2">
      <label className={PROPERTY_LABEL_CLASS}>Exit rules (optional)</label>
      <p className={PROPERTY_HINT_CLASS}>
        Checked before every step. A contact who matches one leaves the journey
        and gets nothing more from it.
      </p>
      {rules.map((rule, index) => (
        <div key={ruleKeys[index]} className={CONDITION_GROUP_CLASS}>
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs font-medium text-foreground">
              Remove the contact if…
            </span>
            <RemoveRowButton
              label={`Remove exit rule ${index + 1}`}
              onClick={() => setRule(index, null)}
            />
          </div>
          <ConditionEditor
            label={`Exit rule ${index + 1}`}
            value={rule}
            onChange={(next) => setRule(index, next)}
            catalog={catalog}
            issues={issues.byRule[index]}
          />
        </div>
      ))}
      <ConditionIssueList issues={issues.list} />
      {rules.length < MAX_EXIT_RULES ? (
        <button
          type="button"
          className={CONDITION_LINK_CLASS}
          onClick={() => {
            setKeys([...ruleKeys, nextDraftId()]);
            onChange(writeExitRules(settings, [...rules, freshRule(catalog)]));
          }}
        >
          + Add an exit rule
        </button>
      ) : (
        <p className={PROPERTY_HINT_CLASS}>
          A journey has at most {MAX_EXIT_RULES} exit rules.
        </p>
      )}
    </div>
  );
}
