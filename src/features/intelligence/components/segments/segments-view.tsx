"use client";

import {
  PlusSignIcon,
  ShieldCheckIcon as ShieldCheckGlyph,
  SparklesIcon as SparklesGlyph,
  UserGroupIcon as UserGroupGlyph,
} from "@hugeicons/core-free-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { hugeicon } from "@/components/common";

import { SavedSegmentsList } from "./saved-segments-list";
import { SegmentPreviewCard } from "./segment-preview-card";
import { SegmentRuleRow } from "./segment-rule-row";
import type { SegmentRules } from "@/features/intelligence/contracts/segment-rules";
import { intelligenceService } from "@/features/intelligence/intelligence.service";
import { segmentRulesService } from "@/features/intelligence/segment-rules.service";
import {
  fromCanonicalRules,
  newRule,
  operatorsForField,
  type Rule,
  toCanonicalRules,
} from "@/features/intelligence/utils/segment-builder";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");
const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");
const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");

export function SegmentsView() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [describe, setDescribe] = useState("");
  const [match, setMatch] = useState<"AND" | "OR">("AND");
  const [rules, setRules] = useState<Rule[]>([
    newRule("portfolio_value_usd", "gt", "10"),
    newRule("last_active_at", "within_days", "7"),
  ]);

  // The one shape every writer saves. An incomplete row is an error naming
  // it, never dropped: dropping a row from "all" would widen the segment.
  const canonical = useMemo(
    () => toCanonicalRules(match, rules),
    [match, rules]
  );

  const updateRule = (id: string, key: keyof Rule, value: string) =>
    setRules((rs) => rs.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  // Changing the field can invalidate the current operator (e.g. switching a
  // numeric field to "Last active"), so snap to a valid operator for the field.
  const changeField = (id: string, field: string) =>
    setRules((rs) =>
      rs.map((r) => {
        if (r.id !== id) return r;
        const ops = operatorsForField(field);
        const operator = ops.some((o) => o.value === r.operator)
          ? r.operator
          : ops[0].value;
        return { ...r, field, operator };
      })
    );
  const removeRule = (id: string) =>
    setRules((rs) => rs.filter((r) => r.id !== id));

  const resetBuilder = () => {
    setName("");
    setDescribe("");
    setMatch("AND");
    setRules([newRule()]);
  };

  const createSegment = async (missingName: string) => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error(missingName);
    if (!canonical.ok) throw new Error(canonical.error);
    return intelligenceService.createSegment({
      name: trimmed,
      rules: canonical.rules,
    });
  };

  const saveMutation = useMutation({
    mutationFn: () => createSegment("Segment name is required"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["intelligence", "segments"],
      });
      toast.success("Segment saved");
      resetBuilder();
    },
    onError: (err: unknown) =>
      toast.error(
        err instanceof Error ? err.message : "Failed to save segment"
      ),
  });

  // Natural language -> canonical rules, shown as editable rows for the user
  // to confirm before anything is saved. Rules the builder cannot show in
  // full are refused rather than shown narrower.
  const generateMutation = useMutation({
    mutationFn: (prompt: string) => segmentRulesService.generateRules(prompt),
    onSuccess: ({ rules: generated }) => {
      if (!generated) {
        toast.info(
          "Couldn't turn that into rules. Try rephrasing, or build below by hand."
        );
        return;
      }
      const rows = fromCanonicalRules(generated);
      if (!rows) {
        toast.info(
          "Those rules need the API to edit. Build below by hand instead."
        );
        return;
      }
      setMatch(rows.match);
      setRules(rows.rows);
      toast.success(
        `Generated ${rows.rows.length} rule${rows.rows.length === 1 ? "" : "s"}. Check them below before saving.`
      );
    },
    onError: (err: unknown) =>
      toast.error(
        err instanceof Error ? err.message : "Couldn't generate rules"
      ),
  });

  const handleGenerate = () => {
    const prompt = describe.trim();
    if (!prompt) {
      toast.info("Describe your audience first.");
      return;
    }
    generateMutation.mutate(prompt);
  };

  // "Create campaign from segment": save the segment, then open the campaign
  // builder with it pre-selected as the audience (form.tsx reads ?segment=).
  const campaignFromSegmentMutation = useMutation({
    mutationFn: () => createSegment("Name your segment first"),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({
        queryKey: ["intelligence", "segments"],
      });
      router.push(
        `/campaigns/new?segment=${encodeURIComponent(res.segmentId)}`
      );
    },
    onError: (err: unknown) =>
      toast.error(
        err instanceof Error ? err.message : "Couldn't start the campaign"
      ),
  });

  // Live preview: debounce the draft rules and ask the backend, through the
  // same evaluator a send uses. Only complete rules are previewed: the
  // preview route counts the whole workspace when given no rules.
  const [previewRules, setPreviewRules] = useState<SegmentRules | null>(null);
  useEffect(() => {
    if (!canonical.ok) {
      setPreviewRules(null);
      return;
    }
    const handle = window.setTimeout(
      () => setPreviewRules(canonical.rules),
      400
    );
    return () => window.clearTimeout(handle);
  }, [canonical]);

  const previewQuery = useQuery({
    queryKey: ["intelligence", "segments", "preview", previewRules],
    queryFn: ({ signal }) => {
      // `enabled` guarantees rules, but narrow explicitly for the type.
      if (!previewRules) throw new Error("No preview rules");
      return segmentRulesService.previewRules(previewRules, undefined, {
        signal,
      });
    },
    enabled: previewRules !== null,
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      {/* Builder */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">New segment</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
            Draft
          </span>
        </div>

        <div className="mt-6 space-y-2">
          <label
            htmlFor="segment-name"
            className="text-sm font-medium text-foreground"
          >
            Segment name
          </label>
          <input
            id="segment-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Base whales"
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>

        <div className="mt-5 space-y-2">
          <label className="text-sm font-medium text-foreground">
            Describe your audience
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-2">
            <SparklesIcon
              aria-hidden="true"
              className="ml-1 h-4 w-4 text-primary"
            />
            <input
              value={describe}
              onChange={(e) => setDescribe(e.target.value)}
              placeholder="e.g. Wallets worth over $10,000 who opened our last email but didn't buy"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={handleGenerate}
              disabled={
                generateMutation.isPending || describe.trim().length === 0
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <SparklesIcon aria-hidden="true" className="h-4 w-4" />
              {generateMutation.isPending ? "Generating…" : "Generate"}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            The prompt becomes editable rules below - tweak anything by hand.
          </p>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <span className="text-sm font-medium text-foreground">Match</span>
          <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
            {(["AND", "OR"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMatch(m)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  match === m
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m === "AND" ? "All (AND)" : "Any (OR)"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {rules.map((rule, index) => (
            <SegmentRuleRow
              key={rule.id}
              rule={rule}
              prefix={index === 0 ? "Where" : match}
              onFieldChange={(v) => changeField(rule.id, v)}
              onChange={(key, v) => updateRule(rule.id, key, v)}
              onRemove={() => removeRule(rule.id)}
            />
          ))}
          <button
            type="button"
            onClick={() => setRules((rs) => [...rs, newRule()])}
            className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-link hover:text-link/80"
          >
            <PlusIcon aria-hidden="true" className="h-4 w-4" />
            Add rule
          </button>
        </div>

        <div className="mt-5 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <ShieldCheckIcon
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
          />
          <p>
            A wallet we have not priced or enriched yet is never counted as
            above or below a value. Use &quot;is unknown&quot; to find those
            wallets.
          </p>
        </div>

        <div className="mt-6 flex justify-end gap-2 border-t border-border/50 pt-5">
          <button
            type="button"
            onClick={resetBuilder}
            className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || name.trim().length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UserGroupIcon aria-hidden="true" className="h-4 w-4" />
            {saveMutation.isPending ? "Saving…" : "Save segment"}
          </button>
        </div>
      </div>

      {/* Right column: live preview + saved segments */}
      <div className="space-y-6">
        <SegmentPreviewCard
          preview={previewQuery.data ?? null}
          isFetching={previewQuery.isFetching}
          isError={previewQuery.isError}
          draftProblem={canonical.ok ? null : canonical.error}
          onCreateCampaign={() => campaignFromSegmentMutation.mutate()}
          creatingCampaign={campaignFromSegmentMutation.isPending}
        />
        <SavedSegmentsList />
      </div>
    </div>
  );
}

export default SegmentsView;
