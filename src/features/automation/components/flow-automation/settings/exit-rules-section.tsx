"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { ConditionEditor } from "@/automation/components/conditions/condition-editor";
import { ConditionIssueList } from "@/automation/components/conditions/condition-issue-list";
import { Field } from "@/automation/components/flow-automation/step-panel/panel-ui";
import {
  useExitRules,
  type UseExitRulesParams,
} from "@/automation/hooks/use-exit-rules";
import type { ExitRuleIssues } from "@/automation/utils/conditions/condition-issues";
import { MAX_EXIT_RULES } from "@/automation/utils/conditions/goal-settings";

export interface ExitRulesSectionProps extends UseExitRulesParams {
  issues: ExitRuleIssues;
}

/**
 * Exit rules: each one ends the journey for a contact the moment it is true.
 * Checked before every step, so "Remove the contact if..." is literal.
 */
export function ExitRulesSection({ issues, ...params }: ExitRulesSectionProps) {
  const { rules, ruleKeys, setRule, addRule } = useExitRules(params);

  return (
    <Field
      label="Exit rules"
      optional
      hint="Checked before every step. A contact who matches one leaves the journey and gets nothing more from it."
    >
      {rules.map((rule, index) => (
        <div key={ruleKeys[index]} className="cde-group">
          <div className="cde-group__head">
            <span className="abp-label">Remove the contact if…</span>
            <span className="flex-1" />
            <button
              type="button"
              className="abp-x"
              aria-label={`Remove exit rule ${index + 1}`}
              onClick={() => setRule(index, null)}
            >
              <Icon icon={Cancel01Icon} className="size-3.5" />
            </button>
          </div>
          <ConditionEditor
            label={`Exit rule ${index + 1}`}
            value={rule}
            onChange={(next) => setRule(index, next)}
            catalog={params.catalog}
            issues={issues.byRule[index]}
          />
        </div>
      ))}
      <ConditionIssueList issues={issues.list} />
      {rules.length < MAX_EXIT_RULES ? (
        <button type="button" className="abp-link" onClick={addRule}>
          Add an exit rule
        </button>
      ) : (
        <p className="abp-hint">
          A journey has at most {MAX_EXIT_RULES} exit rules.
        </p>
      )}
    </Field>
  );
}
