"use client";

import { useQuery } from "@tanstack/react-query";
import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

import { useVoiceInput } from "@/hooks/use-voice-input";

import {
  ALLOWED_UPLOAD_RE,
  MAX_UPLOAD_BYTES,
} from "@/features/intelligence/constants/query";
import { intelligenceService } from "@/features/intelligence/intelligence.service";
import type {
  ChatAttachment,
  ChatMessage,
  NextStep,
} from "@/features/intelligence/types/query";
import { buildNextSteps } from "@/features/intelligence/utils/query/next-steps";

type VoiceInput = ReturnType<typeof useVoiceInput>;

export interface UseChatSessionParams {
  activeSurface: "chat" | "sql";
  initialChatPrompt?: string;
  /** Controlled history-panel disclosure; internal state is used when omitted. */
  controlledHistoryOpen?: boolean;
  onHistoryOpenChange?: (open: boolean) => void;
  chatMessages: ChatMessage[];
  agentPending: boolean;
  /** The agent run's stable submit; returns false when nothing was sent. */
  submitAgent: (prompt: string, attachment?: ChatAttachment | null) => boolean;
}

export interface UseChatSessionResult {
  chatPrompt: string;
  setChatPrompt: (value: string) => void;
  voice: VoiceInput;
  attachment: ChatAttachment | null;
  attachmentUploading: boolean;
  clearAttachment: () => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  handleFileSelected: (file: File | null) => Promise<void>;
  chatThreadEndRef: RefObject<HTMLDivElement | null>;
  /** Stable. Sends the prompt plus any attached file, then clears the composer. */
  submitChatPrompt: (prompt: string) => void;
  /** A single suggested follow-up for the latest answer; null while a run is in flight. */
  suggestedNext: NextStep | null;
  historyOpen: boolean;
  setHistoryOpen: (open: boolean) => void;
  historyQuery: ReturnType<typeof useHistoryQuery>;
}

function useHistoryQuery() {
  return useQuery({
    queryKey: ["intelligence", "query", "history"],
    queryFn: async () => {
      const res = await intelligenceService.getQueryHistory();
      const items = Array.isArray(res)
        ? res
        : ((res as { items?: unknown[] }).items ?? []);
      return Array.isArray(items) ? items : [];
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** The chat composer: prompt text, dictation, file attachment, history panel and follow-up hint. */
export function useChatSession({
  activeSurface,
  initialChatPrompt,
  controlledHistoryOpen,
  onHistoryOpenChange,
  chatMessages,
  agentPending,
  submitAgent,
}: UseChatSessionParams): UseChatSessionResult {
  const [chatPrompt, setChatPrompt] = useState(initialChatPrompt ?? "");
  const voice = useVoiceInput(
    (text) =>
      setChatPrompt((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text)),
    (message) => toast.error(message)
  );
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  // Mirrors `attachment` so submitChatPrompt can stay stable.
  const attachmentRef = useRef<ChatAttachment | null>(null);
  const [attachmentUploading, setAttachmentUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatThreadEndRef = useRef<HTMLDivElement | null>(null);
  const [historyOpenLocal, setHistoryOpenLocal] = useState(false);
  // Controlled when the page drives it from the tab-bar icon, else self-owned.
  const historyOpen = controlledHistoryOpen ?? historyOpenLocal;
  const onHistoryOpenChangeRef = useRef(onHistoryOpenChange);
  onHistoryOpenChangeRef.current = onHistoryOpenChange;
  const setHistoryOpen = useCallback((next: boolean) => {
    setHistoryOpenLocal(next);
    onHistoryOpenChangeRef.current?.(next);
  }, []);

  const historyQuery = useHistoryQuery();

  const updateAttachment = useCallback((next: ChatAttachment | null) => {
    attachmentRef.current = next;
    setAttachment(next);
  }, []);
  const clearAttachment = useCallback(
    () => updateAttachment(null),
    [updateAttachment]
  );

  const handleFileSelected = useCallback(
    async (file: File | null) => {
      if (!file) return;
      if (!ALLOWED_UPLOAD_RE.test(file.name)) {
        toast.error("Supported files: .csv, .tsv, .txt, .md, .json, .pdf.");
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error("That file is over the 5 MB limit.");
        return;
      }
      setAttachmentUploading(true);
      try {
        const uploaded = await intelligenceService.uploadAttachment(file);
        updateAttachment(uploaded);
      } catch {
        toast.error("Could not upload that file. Please try again.");
      } finally {
        setAttachmentUploading(false);
      }
    },
    [updateAttachment]
  );

  const submitChatPrompt = useCallback(
    (prompt: string) => {
      if (!submitAgent(prompt, attachmentRef.current)) return;
      setChatPrompt("");
      updateAttachment(null);
    },
    [submitAgent, updateAttachment]
  );

  useEffect(() => {
    if (activeSurface !== "chat") return;
    const node = chatThreadEndRef.current;
    if (!node || typeof node.scrollIntoView !== "function") return;
    node.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeSurface, chatMessages.length, agentPending]);

  // The recommended follow-up attaches only to the most recent answer, so the
  // thread does not accumulate stale suggestions on every past turn.
  const lastAssistantMessage = useMemo(() => {
    for (let i = chatMessages.length - 1; i >= 0; i -= 1) {
      if (chatMessages[i].role === "assistant") return chatMessages[i];
    }
    return undefined;
  }, [chatMessages]);

  const suggestedNext = useMemo<NextStep | null>(() => {
    if (!lastAssistantMessage || agentPending) return null;
    if (lastAssistantMessage.kind === "error") return null;
    return buildNextSteps(lastAssistantMessage)[0] ?? null;
  }, [lastAssistantMessage, agentPending]);

  return {
    chatPrompt,
    setChatPrompt,
    voice,
    attachment,
    attachmentUploading,
    clearAttachment,
    fileInputRef,
    handleFileSelected,
    chatThreadEndRef,
    submitChatPrompt,
    suggestedNext,
    historyOpen,
    setHistoryOpen,
    historyQuery,
  };
}
