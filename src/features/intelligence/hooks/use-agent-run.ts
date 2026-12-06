"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { THINKING_NOISE_EVENTS } from "@/intelligence/constants/query";
import { intelligenceKeys } from "@/intelligence/intelligence.queries";
import {
  type IntelligenceAgentQueryBody,
  type IntelligenceAgentQueryResponse,
  type IntelligenceAgentStep,
  intelligenceService,
} from "@/intelligence/intelligence.service";
import type {
  ChatAttachment,
  ChatMessage,
  QueryScope,
  StreamActivityEntry,
} from "@/intelligence/types/query";
import { toAgentFailureReport } from "@/intelligence/utils/query/agent-failure";
import {
  extractAnswerToken,
  extractConversationId,
  getFallbackReasoningActivity,
  isAbortError,
  toStreamActivityEntry,
  toStreamFinalResponse,
  toStreamStep,
} from "@/intelligence/utils/query/agent-stream";
import { buildAssistantMessage } from "@/intelligence/utils/query/assistant-message";
import { isStreamIdleTimeoutError } from "@/intelligence/utils/stream-idle-timeout";

interface AgentRunVariables {
  prompt: string;
  attachmentFileId?: string;
}

export interface UseAgentRunParams {
  scope: QueryScope;
  /** Called with the stored query id of a finished answer, or null when it has none. */
  onQueryResolved: (queryId: string | null) => void;
}

export interface UseAgentRunResult {
  chatMessages: ChatMessage[];
  isPending: boolean;
  /** Answer text streamed token by token; "" outside a run. */
  streamingAnswer: string;
  streamFallbackUsed: boolean;
  reasoningTimeline: StreamActivityEntry[];
  /** Stable. Returns false (and does nothing) when there is nothing to send. */
  submit: (prompt: string, attachment?: ChatAttachment | null) => boolean;
  /** Stable. Aborts the in-flight run and its stream. */
  stop: () => void;
  /** Stable. Clears the run's mutation state and live activity. */
  resetRun: () => void;
}

const ABORT_MESSAGE_PARTS = ["canceled", "cancelled", "aborted"];

const isStoppedRun = (err: unknown): boolean => {
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return isAbortError(err) || ABORT_MESSAGE_PARTS.some((p) => msg.includes(p));
};

const buildAgentRequest = (
  prompt: string,
  attachmentFileId: string | undefined,
  conversationId: string | null,
  scope: QueryScope
): IntelligenceAgentQueryBody => ({
  conversationId: conversationId ?? undefined,
  message: prompt,
  prompt,
  attachmentFileId,
  protocol: scope.protocolName,
  chain: scope.chains.length === 1 ? scope.primaryChain : undefined,
  chains: scope.chains.length > 0 ? scope.chains : undefined,
  contractAddresses: scope.contractAddresses,
  // "fast" runs the agent's decision loop on the chat model (Claude Sonnet)
  // rather than escalating every step to the slow reasoning model, which was
  // making interactive answers take ~2 minutes. Sonnet answers these
  // tool-using questions correctly and in a fraction of the time; reserve
  // "best" for offline/deep analysis, not the live chat.
  mode: "auto",
  useProjectSettings: true,
  useProtocolRegistry: true,
});

/**
 * The agent chat run: streams the answer over SSE (falling back to one
 * blocking call), owns the thread's messages and the live progress state.
 * `submit` and `stop` keep a stable identity; values that change between
 * renders are read through refs.
 */
export function useAgentRun({
  scope,
  onQueryResolved,
}: UseAgentRunParams): UseAgentRunResult {
  const queryClient = useQueryClient();
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [streamActivity, setStreamActivity] = useState<StreamActivityEntry[]>(
    []
  );
  // Answer text streamed token-by-token off the SSE `answer_token` events, shown
  // in the thinking bubble so the answer visibly forms before the durable query
  // resolves. Purely additive UI over the authoritative blocking result - if the
  // backend never streams tokens this stays "" and behavior is unchanged.
  const [streamingAnswer, setStreamingAnswer] = useState("");
  const [streamFallbackUsed, setStreamFallbackUsed] = useState(false);
  const [lastSubmittedPrompt, setLastSubmittedPrompt] = useState("");

  const agentAbortRef = useRef<AbortController | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const lastPromptRef = useRef("");
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const onQueryResolvedRef = useRef(onQueryResolved);
  onQueryResolvedRef.current = onQueryResolved;

  const agentMutation = useMutation<
    IntelligenceAgentQueryResponse,
    Error,
    AgentRunVariables
  >({
    mutationFn: async ({ prompt, attachmentFileId }) => {
      const trimmedPrompt = prompt.trim();
      if (trimmedPrompt.length === 0 && !attachmentFileId) {
        throw new Error("Write a message first");
      }
      const request = buildAgentRequest(
        trimmedPrompt,
        attachmentFileId,
        conversationIdRef.current,
        scopeRef.current
      );
      setStreamActivity([]);
      setStreamingAnswer("");
      setStreamFallbackUsed(false);

      const collectedSteps: IntelligenceAgentStep[] = [];
      let streamFinalResponse: IntelligenceAgentQueryResponse | undefined;
      const streamAbortController = new AbortController();
      // Lets the user stop a long-running agent; also tears down the SSE stream.
      const runAbort = new AbortController();
      agentAbortRef.current = runAbort;
      runAbort.signal.addEventListener("abort", () =>
        streamAbortController.abort()
      );

      const streamPromise = intelligenceService
        .streamAgentQuery(request, {
          signal: streamAbortController.signal,
          onEvent: (event) => {
            const eventConversationId = extractConversationId(event.data);
            if (eventConversationId) {
              conversationIdRef.current = eventConversationId;
            }

            // Answer tokens stream into the live preview, not the step timeline.
            const answerToken = extractAnswerToken(event);
            if (answerToken !== null) {
              setStreamingAnswer((prev) => prev + answerToken);
              return;
            }

            // Skip the agent's internal scaffolding events (booting, loading the
            // resource/tool catalogs, generic "next step"). They are the same on
            // every run and add noise, not insight - the timeline should show the
            // decisions and tool calls that are specific to THIS question.
            if (THINKING_NOISE_EVENTS.has(event.type ?? "")) return;

            const activityEntry = toStreamActivityEntry(event);
            setStreamActivity((prev) =>
              [
                ...prev.filter(
                  (entry) =>
                    !(
                      entry.label === activityEntry.label &&
                      entry.detail === activityEntry.detail &&
                      entry.tone === activityEntry.tone
                    )
                ),
                {
                  id: `${event.type ?? "event"}-${prev.length}-${Date.now()}`,
                  ...activityEntry,
                },
              ].slice(-12)
            );

            const nextStep = toStreamStep(event);
            if (
              nextStep &&
              !collectedSteps.some(
                (step) =>
                  step.toolName === nextStep.toolName &&
                  step.description === nextStep.description
              )
            ) {
              collectedSteps.push(nextStep);
            }

            const maybeResponse = toStreamFinalResponse(event, collectedSteps);
            if (maybeResponse) {
              streamFinalResponse = maybeResponse;
            }
          },
        })
        .catch((error) => {
          if (isAbortError(error)) return;
          // A silent stream is a failed run (reported through onError), not a
          // cue to start a second blocking run that could hang the same way.
          if (isStreamIdleTimeoutError(error)) throw error;
          setStreamFallbackUsed(true);
        });

      // The SSE stream is the single source of truth. It drives the live
      // progress UI and emits the final answer - with plan, structuredResult and
      // steps - on its `final` event, so awaiting it is ONE agent run per
      // message. The parallel blocking queryAgent + deterministic planAgent that
      // used to run alongside it were a second and third execution of the SAME
      // turn; the stream already carries everything they returned.
      await streamPromise;

      if (streamFinalResponse) {
        if (typeof streamFinalResponse.conversationId === "string") {
          conversationIdRef.current = streamFinalResponse.conversationId;
        }
        return streamFinalResponse;
      }

      // The stream failed or ended without a final answer - fall back to a
      // SINGLE blocking run rather than leave the user empty-handed.
      setStreamFallbackUsed(true);
      const fallback = await intelligenceService.queryAgent(
        request,
        undefined,
        {
          signal: runAbort.signal,
        }
      );
      if (typeof fallback.conversationId === "string") {
        conversationIdRef.current = fallback.conversationId;
      }
      return fallback;
    },
    onSuccess: (res) => {
      if (
        typeof res.conversationId === "string" &&
        res.conversationId.length > 0
      ) {
        conversationIdRef.current = res.conversationId;
      }
      const assistantMessage = buildAssistantMessage(res);
      if (assistantMessage) {
        setChatMessages((prev) => [...prev, assistantMessage]);
      }
      onQueryResolvedRef.current(
        typeof res.queryId === "string" && res.queryId.length > 0
          ? res.queryId
          : null
      );

      // Agent runs spend on-chain data credits - refresh the meter.
      queryClient
        .invalidateQueries({ queryKey: intelligenceKeys.credits() })
        .catch(() => undefined);
    },
    onError: (err) => {
      // User pressed Stop (or the run was aborted) - exit quietly.
      if (isStoppedRun(err)) {
        setStreamActivity((prev) => [
          ...prev.slice(-3),
          {
            id: `stream-stopped-${Date.now()}`,
            label: "Stopped",
            detail: "Run cancelled.",
            tone: "warning",
          },
        ]);
        return;
      }
      const errorReport = toAgentFailureReport(err, {
        prompt: lastPromptRef.current,
        conversationId: conversationIdRef.current,
      });
      const { message } = errorReport;
      console.error("[intelligence] agent chat failure", errorReport, err);
      setStreamActivity((prev) => [
        ...prev.slice(-3),
        {
          id: `stream-error-${Date.now()}`,
          label: "Error",
          detail: message,
          tone: "error",
        },
      ]);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `assistant-error-${Date.now()}`,
          role: "assistant",
          kind: "error",
          // Lead with actionable guidance for known failures (agent not
          // configured, out of credits, rate-limited); fall back to a generic,
          // de-branded line. The raw backend message stays in the bug report.
          content:
            errorReport.guidance ??
            "I couldn't complete that request. Please try again or refine the prompt.",
          rationale: message,
          errorReport,
          queryReady: false,
        },
      ]);
      toast.error(
        errorReport.guidance
          ? "The on-chain agent isn't available right now."
          : "I couldn't complete that request."
      );
    },
    onSettled: () => {
      agentAbortRef.current = null;
      // The committed message now owns the answer; drop the live preview.
      setStreamingAnswer("");
    },
  });

  // `mutate` and `reset` are stable across renders in React Query v5.
  const { mutate, reset, isPending } = agentMutation;

  const submit = useCallback(
    (prompt: string, attachment?: ChatAttachment | null) => {
      const trimmedPrompt = prompt.trim();
      if (trimmedPrompt.length === 0 && !attachment) return false;

      // The user sees their own words plus a file chip; the agent receives the
      // file id, which the server resolves to text and folds in as data. The raw
      // content never rides the client request.
      const displayText =
        trimmedPrompt.length > 0
          ? trimmedPrompt
          : `Take a look at ${attachment?.name ?? "the attached file"}.`;

      setChatMessages((prev) => [
        ...prev,
        {
          id: `user-${Date.now()}`,
          role: "user",
          content: displayText,
          attachmentName: attachment?.name,
        },
      ]);
      lastPromptRef.current = displayText;
      setLastSubmittedPrompt(displayText);
      mutate({ prompt: displayText, attachmentFileId: attachment?.id });
      return true;
    },
    [mutate]
  );

  const stop = useCallback(() => {
    agentAbortRef.current?.abort();
    agentAbortRef.current = null;
  }, []);

  const resetRun = useCallback(() => {
    reset();
    setStreamActivity([]);
    setStreamFallbackUsed(false);
  }, [reset]);

  const reasoningTimeline = useMemo(() => {
    // Live steps from the agent stream take precedence.
    if (streamActivity.length > 0) return streamActivity.slice(-12);
    // No live events. Only show the generic scripted progress once we've
    // actually fallen back to the durable query (stream failed). At the very
    // start of a run, show nothing and let the "Thinking" pulse convey activity
    // until the agent's real steps stream in - so the thinking never looks
    // canned or pre-baked.
    return streamFallbackUsed
      ? getFallbackReasoningActivity(true, lastSubmittedPrompt)
      : [];
  }, [streamActivity, streamFallbackUsed, lastSubmittedPrompt]);

  return {
    chatMessages,
    isPending,
    streamingAnswer,
    streamFallbackUsed,
    reasoningTimeline,
    submit,
    stop,
    resetRun,
  };
}
