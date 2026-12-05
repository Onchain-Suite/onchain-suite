"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  type IntelligenceQueryStartersResponse,
  type IntelligenceQuerySuggestionsResponse,
  intelligenceService,
} from "@/features/intelligence/intelligence.service";
import type { QueryScope } from "@/features/intelligence/types/query";

export interface UseSqlAssistantResult {
  assistantPrompt: string;
  setAssistantPrompt: (value: string) => void;
  trimmedAssistantPrompt: string;
  generateSqlMutation: ReturnType<typeof useGenerateSql>;
  suggestionsMutation: ReturnType<typeof useSuggestions>;
  starters: IntelligenceQueryStartersResponse["items"];
  suggestionItems: IntelligenceQuerySuggestionsResponse["suggestions"];
}

function useGenerateSql(trimmedPrompt: string) {
  return useMutation({
    mutationFn: async () => {
      if (trimmedPrompt.length === 0) {
        throw new Error("Write a prompt first");
      }
      return intelligenceService.generateSql({
        prompt: trimmedPrompt,
        mode: "best",
      });
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to generate SQL";
      toast.error(message);
    },
  });
}

function useSuggestions(trimmedPrompt: string, scope: QueryScope) {
  return useMutation({
    mutationFn: async () => {
      if (trimmedPrompt.length === 0) {
        throw new Error("Write a prompt first");
      }
      return intelligenceService.getQuerySuggestions({
        prompt: trimmedPrompt,
        protocol: scope.protocolName,
        sector: scope.sector,
        chain: scope.chains.length === 1 ? scope.primaryChain : undefined,
        contractAddresses: scope.contractAddresses,
        includeSql: true,
        limit: 3,
        mode: "best",
      });
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to load query ideas";
      toast.error(message);
    },
  });
}

/** The "describe what you want" helper above the SQL editor: generate SQL, query ideas, starters. */
export function useSqlAssistant(scope: QueryScope): UseSqlAssistantResult {
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const trimmedAssistantPrompt = assistantPrompt.trim();

  const generateSqlMutation = useGenerateSql(trimmedAssistantPrompt);
  const suggestionsMutation = useSuggestions(trimmedAssistantPrompt, scope);

  const startersQuery = useQuery({
    queryKey: ["intelligence", "query", "starters"],
    queryFn: () => intelligenceService.getQueryStarters(),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const starters = useMemo(
    () => startersQuery.data?.items ?? [],
    [startersQuery.data?.items]
  );
  const suggestionItems = useMemo(
    () => suggestionsMutation.data?.suggestions ?? [],
    [suggestionsMutation.data?.suggestions]
  );

  return {
    assistantPrompt,
    setAssistantPrompt,
    trimmedAssistantPrompt,
    generateSqlMutation,
    suggestionsMutation,
    starters,
    suggestionItems,
  };
}
