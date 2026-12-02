"use client";

import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { memo, useMemo } from "react";

import type { TemplateVariable } from "../../contracts/templates";
import {
  type DraftFields,
  syncVariables,
  undeclaredVariables,
  usedVariables,
} from "../../utils/templates";
import { Icon } from "@/shared/components/common/hugeicon";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Switch } from "@/shared/components/ui/switch";

/**
 * The variables a send passes. Required ones refuse a send without them
 * (`422 TEMPLATE_VARIABLE_MISSING`); a default fills a blank. Variables used
 * in the content but not listed can be added in one click.
 */
export const TemplateVariables = memo(function TemplateVariables({
  draft,
  error,
  onChange,
}: {
  draft: DraftFields;
  error?: string;
  onChange: (variables: TemplateVariable[]) => void;
}) {
  const used = useMemo(() => usedVariables(draft), [draft]);
  const undeclared = useMemo(
    () => undeclaredVariables(draft.variables, used),
    [draft.variables, used]
  );
  const vars = draft.variables;

  const patch = (i: number, next: Partial<TemplateVariable>) =>
    onChange(vars.map((v, j) => (j === i ? { ...v, ...next } : v)));

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-(--text-primary)">
          Variables
        </h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange([...vars, { name: "", required: false, default: null }])
          }
        >
          <Icon icon={Add01Icon} className="size-4" />
          Add
        </Button>
      </div>
      {undeclared.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-(--status-info-bg) px-3 py-2 text-[12.5px] text-(--status-info-text)">
          <span>
            Used but not listed:{" "}
            <span className="font-mono">{undeclared.join(", ")}</span>
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange(syncVariables(vars, used))}
          >
            Add {undeclared.length === 1 ? "it" : "them"}
          </Button>
        </div>
      ) : null}
      {vars.length === 0 ? (
        <p className="text-[12.5px] text-(--text-tertiary)">
          No variables. Type {"{{ name }}"} in the subject or body to use one.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          <li className="hidden grid-cols-[minmax(0,1fr)_88px_minmax(0,1fr)_32px] gap-2 px-0.5 text-[11px] font-semibold tracking-[0.3px] text-(--text-tertiary) uppercase sm:grid">
            <span>Name</span>
            <span>Required</span>
            <span>Default</span>
            <span />
          </li>
          {vars.map((v, i) => (
            // Names are edited in place and may repeat while typing, so the
            // row's position is its identity here.
            <li
              key={i}
              className="grid grid-cols-[minmax(0,1fr)_88px_minmax(0,1fr)_32px] items-center gap-2"
            >
              <Input
                aria-label="Variable name"
                className="h-9 font-mono text-[12.5px]"
                value={v.name}
                placeholder="order_id"
                onChange={(e) => patch(i, { name: e.target.value.trim() })}
              />
              <span className="flex justify-center">
                <Switch
                  aria-label={`${v.name || "Variable"} is required`}
                  checked={v.required}
                  onCheckedChange={(checked) => patch(i, { required: checked })}
                />
              </span>
              <Input
                aria-label="Default value"
                className="h-9 text-[12.5px]"
                value={v.default ?? ""}
                placeholder={v.required ? "None: must be passed" : "Blank"}
                onChange={(e) => patch(i, { default: e.target.value || null })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Remove ${v.name || "variable"}`}
                onClick={() => onChange(vars.filter((_, j) => j !== i))}
              >
                <Icon icon={Delete02Icon} className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p className="text-[12px] text-(--status-error-text)" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
});
