"use client";

import { TrashIcon } from "@heroicons/react/24/outline";
import { useCallback, useMemo } from "react";

import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "../property-select";
import {
  BRANCH_OPERATORS,
  BRANCH_VALUELESS_OPERATORS,
  type BranchRule,
  normalizeBranchRule,
} from "@/features/automation/utils/builder-schema";
import { pickText } from "@/features/automation/utils/coerce";

/**
 * The Branch step as an older backend reads it: flat `{ field, operator,
 * value }` rules on the entry context, top to bottom, and where everyone else
 * goes. Shown until the backend reads contact conditions (v2.5), so a branch
 * built against it still routes the way its runtime expects.
 */
export function LegacyBranchStepFields({
  selectedNodeData,
  updateSelectedNodeData,
  branchTargetOptions,
}: {
  selectedNodeData: Record<string, unknown>;
  updateSelectedNodeData: (patch: Record<string, unknown>) => void;
  /** Steps a rule can route to (every node but this one). */
  branchTargetOptions: PropertySelectOption[];
}) {
  // Branch rules, normalized from either `branches` (builder key) or `rules`
  // (legacy/runtime key) so a node loaded from any source stays editable.
  const branchRules = useMemo<BranchRule[]>(() => {
    const raw = Array.isArray(selectedNodeData.branches)
      ? selectedNodeData.branches
      : Array.isArray(selectedNodeData.rules)
        ? selectedNodeData.rules
        : [];
    return raw.map(normalizeBranchRule);
  }, [selectedNodeData.branches, selectedNodeData.rules]);

  const branchDefaultTarget = pickText(
    selectedNodeData.defaultTarget,
    selectedNodeData.elseTarget,
    selectedNodeData.fallbackTarget
  );

  // Persist rules under both keys so the runtime (reads `rules`/`branches`) and
  // the builder stay in sync - mirrors the tolerant wait/`seconds` fix.
  const writeBranchRules = useCallback(
    (next: BranchRule[]) => {
      updateSelectedNodeData({ branches: next, rules: next });
    },
    [updateSelectedNodeData]
  );

  const addBranchRule = useCallback(() => {
    writeBranchRules([
      ...branchRules,
      {
        id: `rule-${Date.now().toString(36)}`,
        field: "",
        operator: "eq",
        value: "",
        target: "",
      },
    ]);
  }, [branchRules, writeBranchRules]);

  const updateBranchRule = useCallback(
    (id: string, patch: Partial<BranchRule>) => {
      writeBranchRules(
        branchRules.map((rule) =>
          rule.id === id ? { ...rule, ...patch } : rule
        )
      );
    },
    [branchRules, writeBranchRules]
  );

  const removeBranchRule = useCallback(
    (id: string) => {
      writeBranchRules(branchRules.filter((rule) => rule.id !== id));
    },
    [branchRules, writeBranchRules]
  );

  return (
    <div className="space-y-4 rounded-[20px] border border-border bg-card p-4">
      <div>
        <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          Branch logic
        </div>
        <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
          Rules run top to bottom. The first match routes to its target node; if
          none match, the else branch is used.
        </p>
      </div>

      {branchRules.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 px-3 py-4 text-center text-[11px] text-muted-foreground">
          No rules yet. Add one to route matching profiles.
        </div>
      ) : (
        <div className="space-y-3">
          {branchRules.map((rule, index) => {
            const needsValue = !BRANCH_VALUELESS_OPERATORS.has(rule.operator);
            return (
              <div
                key={rule.id}
                className="space-y-2 rounded-xl border border-border bg-background p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    If #{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeBranchRule(rule.id)}
                    aria-label="Remove rule"
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <TrashIcon aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  className={PROPERTY_INPUT_CLASS}
                  placeholder="Field (e.g. tier, balance)"
                  value={rule.field}
                  onChange={(e) =>
                    updateBranchRule(rule.id, {
                      field: e.target.value,
                    })
                  }
                />
                <div
                  className={needsValue ? "grid grid-cols-2 gap-2" : undefined}
                >
                  <PropertySelect
                    placeholder="Operator"
                    value={rule.operator}
                    options={BRANCH_OPERATORS}
                    onChange={(next) =>
                      updateBranchRule(rule.id, {
                        operator: next,
                      })
                    }
                  />
                  {needsValue ? (
                    <input
                      className={PROPERTY_INPUT_CLASS}
                      placeholder="Value"
                      value={rule.value}
                      onChange={(e) =>
                        updateBranchRule(rule.id, {
                          value: e.target.value,
                        })
                      }
                    />
                  ) : null}
                </div>
                <div className="space-y-1">
                  <label className={PROPERTY_LABEL_CLASS}>Route to</label>
                  <PropertySelect
                    placeholder={
                      branchTargetOptions.length > 0
                        ? "Select node"
                        : "Add more nodes first"
                    }
                    value={rule.target}
                    options={branchTargetOptions}
                    onChange={(next) =>
                      updateBranchRule(rule.id, {
                        target: next,
                      })
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={addBranchRule}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
      >
        + Add rule
      </button>

      <div className="space-y-1 border-t border-border pt-3">
        <label className={PROPERTY_LABEL_CLASS}>Else → default branch</label>
        <PropertySelect
          placeholder={
            branchTargetOptions.length > 0
              ? "Select fallback node"
              : "Add more nodes first"
          }
          value={branchDefaultTarget}
          options={branchTargetOptions}
          onChange={(next) => updateSelectedNodeData({ defaultTarget: next })}
        />
        <p className={PROPERTY_HINT_CLASS}>
          Where profiles go when no rule matches.
        </p>
      </div>
    </div>
  );
}
