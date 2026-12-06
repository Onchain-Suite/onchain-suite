"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

import { SegmentRulesEditor } from "./segment-rules-editor";
import { audienceKeys } from "@/audience/audience.queries";
import type { PutSegmentRulesResult, SegmentRules } from "@/audience/contracts";
import {
  SegmentRulesError,
  segmentRulesService,
} from "@/audience/segment-rules.service";
import {
  describeRules,
  isRulesComplete,
  ruleIssuesOf,
  segmentRulesErrorMessage,
} from "@/audience/utils/segment-rules";
import type { ConditionIssue } from "@/automation";
import { useConditionCatalog } from "@/automation";

const NO_ISSUES: ConditionIssue[] = [];

/** Indent per group level; the backend allows two. */
const DEPTH_PADDING = ["", "pl-4", "pl-8"] as const;

export interface SegmentRulesPanelProps {
  segmentId: string;
  segmentName: string;
  rules: SegmentRules;
  onSaved: (result: PutSegmentRulesResult) => void;
}

/**
 * A rule list's rules on its detail page: read-only, with an edit action
 * that saves through `PUT /audience/segments/:id/rules`. Clearing every rule
 * asks first, because the list then stops picking its own contacts.
 */
export function SegmentRulesPanel({
  segmentId,
  segmentName,
  rules,
  onSaved,
}: SegmentRulesPanelProps) {
  const queryClient = useQueryClient();
  const catalog = useConditionCatalog();
  const [draft, setDraft] = useState<SegmentRules | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [saveIssues, setSaveIssues] = useState<ConditionIssue[]>(NO_ISSUES);

  const lines = useMemo(
    () => describeRules(rules, catalog.fields ?? []),
    [rules, catalog.fields]
  );

  const save = useMutation({
    mutationFn: (next: SegmentRules | null) =>
      segmentRulesService.putRules(segmentId, next),
    onSuccess: (result, next) => {
      queryClient.invalidateQueries({ queryKey: audienceKeys.all });
      setEditing(false);
      setConfirmClear(false);
      toast.success(
        next === null
          ? `${segmentName} is now a list you manage by hand.`
          : `Rules saved. ${result.count.toLocaleString()} contact${
              result.count === 1 ? "" : "s"
            } match.`
      );
      onSaved(result);
    },
    onError: (e) => {
      setConfirmClear(false);
      const info = e instanceof SegmentRulesError ? e.info : null;
      if (info) setSaveIssues(ruleIssuesOf(info));
      toast.error(
        info ? segmentRulesErrorMessage(info) : "Couldn't save the rules."
      );
    },
  });

  const startEditing = () => {
    setDraft(rules);
    setSaveIssues(NO_ISSUES);
    setEditing(true);
  };

  const submit = () => {
    if (draft === null) {
      setConfirmClear(true);
      return;
    }
    if (!isRulesComplete(draft)) {
      toast.error("Finish each rule before saving.");
      return;
    }
    save.mutate(draft);
  };

  return (
    <section
      aria-label="List rules"
      className="rounded-2xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Rules</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Contacts join and leave this list on their own as their data
            changes.
          </p>
        </div>
        {!editing ? (
          <Button
            size="sm"
            variant="outline"
            className="rounded-lg"
            onClick={startEditing}
          >
            Edit rules
          </Button>
        ) : null}
      </div>

      {editing ? (
        <div className="mt-4 space-y-4">
          <SegmentRulesEditor
            value={draft}
            onChange={(next) => {
              setDraft(next);
              setSaveIssues(NO_ISSUES);
            }}
            saveIssues={saveIssues}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="rounded-lg text-muted-foreground"
              disabled={save.isPending}
              onClick={() => setConfirmClear(true)}
            >
              Remove all rules
            </Button>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="rounded-lg"
                disabled={save.isPending}
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="rounded-lg"
                disabled={save.isPending}
                onClick={submit}
              >
                {save.isPending ? "Saving…" : "Save rules"}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <ul className="mt-3 space-y-1 text-sm text-foreground">
          {lines.map((line) => (
            <li
              key={line.path}
              className={cn(
                DEPTH_PADDING[Math.min(line.depth, 2)],
                line.heading && "text-muted-foreground"
              )}
            >
              {line.text}
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        open={confirmClear}
        onOpenChange={(open) => !save.isPending && setConfirmClear(open)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove all rules?</AlertDialogTitle>
            <AlertDialogDescription>
              {segmentName} becomes a list you manage by hand. Nobody stays in
              it because they matched the rules; from then on you add and remove
              contacts yourself. No contacts are deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={save.isPending}>
              Keep the rules
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={save.isPending}
              onClick={(e) => {
                e.preventDefault();
                save.mutate(null);
              }}
            >
              {save.isPending ? "Removing…" : "Remove rules"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
