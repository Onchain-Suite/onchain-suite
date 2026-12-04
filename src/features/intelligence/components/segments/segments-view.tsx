"use client";

import {
  PlusIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { intelligenceService } from "../../intelligence.service";
import {
  buildConditions,
  extractSegments,
  newRule,
  operatorsForField,
  type Rule,
} from "../../utils/segment-builder";
import { SavedSegmentsList } from "./saved-segments-list";
import { SegmentPreviewCard } from "./segment-preview-card";
import { SegmentRuleRow } from "./segment-rule-row";

export function SegmentsView() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [describe, setDescribe] = useState("");
  const [match, setMatch] = useState<"AND" | "OR">("AND");
  const [rules, setRules] = useState<Rule[]>([
    newRule("wallet_balance", "gt", "10"),
    newRule("last_active", "within", "7 days"),
  ]);

  const segmentsQuery = useQuery({
    queryKey: ["intelligence", "segments", "list"],
    queryFn: async () => {
      const res = await intelligenceService.listSegments({
        page: 1,
        limit: 100,
      });
      return extractSegments(res);
    },
    retry: false,
    refetchOnWindowFocus: false,
  });

  const savedSegments = useMemo(
    () => segmentsQuery.data ?? [],
    [segmentsQuery.data]
  );

  const updateRule = (id: string, key: keyof Rule, value: string) =>
    setRules((rs) => rs.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  // Changing the field can invalidate the current operator (e.g. switching a
  // numeric field to `last_active`), so snap to a valid operator for the field.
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

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("Segment name is required");
      const conditions = buildConditions(rules);
      if (conditions.length === 0)
        throw new Error("Add at least one complete rule first");
      return intelligenceService.createSegment({
        name: trimmed,
        rules: { match, conditions },
      });
    },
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

  // Natural language -> structured rules. The backend fails soft to an empty
  // rule set, so treat that as "couldn't parse" rather than an error.
  const generateMutation = useMutation({
    mutationFn: (prompt: string) =>
      intelligenceService.generateSegmentRules(prompt),
    onSuccess: ({ match: nextMatch, conditions }) => {
      if (conditions.length === 0) {
        toast.info(
          "Couldn't turn that into rules - try rephrasing, or build below by hand."
        );
        return;
      }
      setMatch(nextMatch);
      setRules(conditions.map((c) => newRule(c.field, c.operator, c.value)));
      toast.success(
        `Generated ${conditions.length} rule${conditions.length === 1 ? "" : "s"} - edit anything below.`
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
    mutationFn: async () => {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("Name your segment first");
      const conditions = buildConditions(rules);
      if (conditions.length === 0)
        throw new Error("Add at least one complete rule first");
      return intelligenceService.createSegment({
        name: trimmed,
        rules: { match, conditions },
      });
    },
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

  // Live preview: debounce the draft rules and ask the backend how many wallets
  // match. Guarded - if the preview endpoint isn't available the query rejects
  // and we fall back to the honest "computed on save" copy (no fabricated data).
  const [previewPayload, setPreviewPayload] = useState<{
    match: "AND" | "OR";
    conditions: { field: string; operator: string; value: number }[];
  } | null>(null);

  useEffect(() => {
    const conditions = buildConditions(rules);
    if (conditions.length === 0) {
      setPreviewPayload(null);
      return;
    }
    const handle = window.setTimeout(() => {
      setPreviewPayload({ match, conditions });
    }, 400);
    return () => window.clearTimeout(handle);
  }, [rules, match]);

  const previewQuery = useQuery({
    queryKey: ["intelligence", "segments", "preview", previewPayload],
    queryFn: ({ signal }) => {
      // `enabled` guarantees a payload, but narrow explicitly for the type.
      if (!previewPayload) throw new Error("No preview payload");
      return intelligenceService.previewSegment(previewPayload, undefined, {
        signal,
      });
    },
    enabled: previewPayload !== null,
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
  const previewCount = previewQuery.data?.matchCount ?? null;
  const sampleWallets = previewQuery.data?.sampleWallets ?? [];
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
            className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-primary hover:text-primary/80"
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
            Balance, token and gas rules are matched with zero-knowledge proofs
            - wallets qualify without their exact values ever being exposed.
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
          previewCount={previewCount}
          isFetching={previewQuery.isFetching}
          sampleWallets={sampleWallets}
          ruleCount={rules.length}
          match={match}
          onCreateCampaign={() => campaignFromSegmentMutation.mutate()}
          creatingCampaign={campaignFromSegmentMutation.isPending}
        />
        <SavedSegmentsList
          segments={savedSegments}
          isLoading={segmentsQuery.isLoading}
        />
      </div>
    </div>
  );
}

export default SegmentsView;
