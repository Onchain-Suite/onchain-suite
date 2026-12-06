"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { SegmentRulesEditor } from "./segment-rules-editor";
import { audienceKeys } from "@/audience/audience.queries";
import type { SegmentRules } from "@/audience/contracts";
import { useSegmentRulesSupported } from "@/audience/hooks/use-segment-preview";
import {
  SegmentRulesError,
  segmentRulesService,
} from "@/audience/segment-rules.service";
import {
  isRulesComplete,
  ruleIssuesOf,
  segmentRulesErrorMessage,
} from "@/audience/utils/segment-rules";
import type { ConditionIssue } from "@/automation";

type ListKind = "picked" | "rules";

const KIND_OPTIONS: { value: ListKind; label: string; hint: string }[] = [
  {
    value: "picked",
    label: "Contacts I add",
    hint: "Add people by hand, from imports or from forms.",
  },
  {
    value: "rules",
    label: "Contacts who match rules",
    hint: "People join and leave on their own as their data changes.",
  },
];

const NO_ISSUES: ConditionIssue[] = [];

export interface NewListFormProps {
  name: string;
  onNameChange: (name: string) => void;
  pending: boolean;
  onCancel: () => void;
  /** Called with the trimmed, non-empty name, for a hand-managed list. */
  onCreate: (name: string) => void;
  /** A rule-based list was created (this form saved it itself). */
  onRuleListCreated: () => void;
}

interface CreateRuleListVars {
  name: string;
  rules: SegmentRules;
}

/** The inline "New list" form on the Lists tab (no modal, per convention). */
export function NewListForm({
  name,
  onNameChange,
  pending,
  onCancel,
  onCreate,
  onRuleListCreated,
}: NewListFormProps) {
  const queryClient = useQueryClient();
  const rulesSupported = useSegmentRulesSupported();
  const [kind, setKind] = useState<ListKind>("picked");
  const [rules, setRules] = useState<SegmentRules | null>(null);
  const [saveIssues, setSaveIssues] = useState<ConditionIssue[]>(NO_ISSUES);

  const createRules = useMutation({
    mutationFn: (input: CreateRuleListVars) =>
      segmentRulesService.createRuleSegment(input.name, input.rules),
    onSuccess: (_seg, input) => {
      queryClient.invalidateQueries({ queryKey: audienceKeys.segmentsAll() });
      toast.success(`Created ${input.name}`);
      setRules(null);
      onRuleListCreated();
    },
    onError: (e) => {
      const info = e instanceof SegmentRulesError ? e.info : null;
      if (info) setSaveIssues(ruleIssuesOf(info));
      toast.error(
        info ? segmentRulesErrorMessage(info) : "Couldn't create the list."
      );
    },
  });

  const byRules = kind === "rules" && rulesSupported === true;
  const busy = pending || createRules.isPending;

  const submit = () => {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      toast.error("Name your list.");
      return;
    }
    if (!byRules) {
      onCreate(trimmed);
      return;
    }
    if (!rules || !isRulesComplete(rules)) {
      toast.error("Finish each rule before creating the list.");
      return;
    }
    createRules.mutate({ name: trimmed, rules });
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <p className="text-sm font-semibold text-foreground">New list</p>
      <div className="mt-3 space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="new-list-name"
            className="text-sm font-medium text-foreground"
          >
            Name
          </label>
          <Input
            id="new-list-name"
            autoFocus
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder={
              byRules
                ? "e.g. 500+ points, not in Discord"
                : "e.g. Newsletter subscribers"
            }
            className="h-10 rounded-lg"
          />
        </div>

        {rulesSupported ? (
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-foreground">
              Who is in it
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {KIND_OPTIONS.map((o) => (
                <label
                  key={o.value}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                >
                  <input
                    type="radio"
                    name="new-list-kind"
                    value={o.value}
                    checked={kind === o.value}
                    onChange={() => setKind(o.value)}
                    className="mt-0.5 accent-primary"
                  />
                  <span>
                    <span className="block text-sm font-medium text-foreground">
                      {o.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {o.hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        {byRules ? (
          <SegmentRulesEditor
            value={rules}
            onChange={(next) => {
              setRules(next);
              setSaveIssues(NO_ISSUES);
            }}
            saveIssues={saveIssues}
          />
        ) : null}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" size="sm" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" disabled={busy} onClick={submit}>
          {busy ? "Creating…" : "Create list"}
        </Button>
      </div>
    </div>
  );
}
