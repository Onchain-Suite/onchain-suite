import {
  ArrowUp01Icon,
  Attachment01Icon,
  Cancel01Icon,
  Mic01Icon,
  StopIcon,
} from "@hugeicons/core-free-icons";
import { memo, type RefObject, useCallback } from "react";
import { toast } from "sonner";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { useVoiceInput } from "@/hooks/use-voice-input";

import { useChatPromptStore } from "@/features/intelligence/stores/chat-prompt.store";
import type {
  ChatAttachment,
  NextStep,
} from "@/features/intelligence/types/query";

interface ChatComposerProps {
  agentPending: boolean;
  /** Stable. Sends the prompt (plus any attachment) and clears the draft when accepted. */
  onSubmit: (prompt: string) => void;
  /** Stable. Aborts the in-flight run. */
  onStop: () => void;
  /** Ghost text accepted with Tab while the draft is empty. */
  suggestedNext: NextStep | null;
  attachment: ChatAttachment | null;
  attachmentUploading: boolean;
  onClearAttachment: () => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileSelected: (file: File | null) => Promise<void>;
}

const notifyVoiceError = (message: string) => toast.error(message);

/**
 * The prompt box. It owns the draft (through the prompt store) and dictation,
 * so a keystroke re-renders this component and nothing above or beside it.
 */
export const ChatComposer = memo(function ChatComposer({
  agentPending,
  onSubmit,
  onStop,
  suggestedNext,
  attachment,
  attachmentUploading,
  onClearAttachment,
  fileInputRef,
  onFileSelected,
}: ChatComposerProps) {
  const prompt = useChatPromptStore((state) => state.prompt);
  const setPrompt = useChatPromptStore((state) => state.setPrompt);
  const voice = useVoiceInput(
    useChatPromptStore.getState().appendPrompt,
    notifyVoiceError
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Tab accepts the ghost suggestion (Claude Code style) when the input is
      // empty, instead of moving focus.
      if (
        e.key === "Tab" &&
        !e.shiftKey &&
        prompt.length === 0 &&
        suggestedNext
      ) {
        e.preventDefault();
        setPrompt(suggestedNext.prompt);
        return;
      }
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (agentPending) return;
        onSubmit(prompt);
      }
    },
    [agentPending, onSubmit, prompt, setPrompt, suggestedNext]
  );

  return (
    <div className="px-4 py-3 backdrop-blur sm:px-6 sm:py-4">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
        {attachmentUploading ? (
          <div className="flex w-fit items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
            <Icon
              icon={Attachment01Icon}
              className="h-3.5 w-3.5 animate-pulse"
            />
            Uploading file...
          </div>
        ) : attachment ? (
          <div className="flex w-fit items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-foreground">
            <Icon
              icon={Attachment01Icon}
              className="h-3.5 w-3.5 text-muted-foreground"
            />
            <span className="max-w-[240px] truncate">{attachment.name}</span>
            <button
              type="button"
              aria-label="Remove attachment"
              onClick={onClearAttachment}
              className="text-muted-foreground hover:text-foreground"
            >
              <Icon icon={Cancel01Icon} className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
        <div className="flex items-end gap-2 rounded-[14px] border border-border bg-muted/40 p-2 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--primary-foreground)_5%,transparent)] transition-all focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/25">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt,.md,.json,.pdf"
            className="hidden"
            onChange={(e) => {
              onFileSelected(e.target.files?.[0] ?? null).catch(
                () => undefined
              );
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="ghost"
            aria-label="Attach a file"
            title="Attach a file (.csv, .txt, .md, .json, .pdf)"
            disabled={attachmentUploading}
            onClick={() => fileInputRef.current?.click()}
            className="h-11 w-11 shrink-0 rounded-full p-0 text-muted-foreground transition-colors hover:text-foreground"
          >
            <Icon icon={Attachment01Icon} className="h-5 w-5" />
          </Button>
          <textarea
            id="agent-chat-input"
            aria-label="Ask the on-chain agent"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            className="max-h-44 min-h-[44px] w-full resize-none bg-transparent px-3 py-2.5 text-sm leading-6 text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
            placeholder={
              prompt.length === 0 && suggestedNext
                ? suggestedNext.prompt
                : "Ask anything about onchain activity…"
            }
          />
          {voice.supported ? (
            <Button
              type="button"
              variant="ghost"
              aria-label={voice.listening ? "Stop dictation" : "Dictate"}
              title={voice.listening ? "Stop dictation" : "Dictate"}
              onClick={voice.toggle}
              className="h-11 w-11 shrink-0 rounded-full p-0 text-muted-foreground transition-colors hover:text-foreground"
            >
              <Icon
                icon={Mic01Icon}
                className={
                  voice.listening
                    ? "h-5 w-5 animate-pulse text-primary"
                    : "h-5 w-5"
                }
              />
            </Button>
          ) : null}
          <Button
            type="button"
            aria-label={agentPending ? "Stop" : "Send"}
            title={agentPending ? "Stop" : "Send"}
            onClick={() => (agentPending ? onStop() : onSubmit(prompt))}
            disabled={
              !agentPending && prompt.trim().length === 0 && !attachment
            }
            className={
              agentPending
                ? "h-11 w-11 shrink-0 rounded-full bg-foreground/10 p-0 text-foreground transition-all hover:bg-foreground/20"
                : "h-11 w-11 shrink-0 rounded-full bg-primary text-primary-foreground p-0 shadow-[0_14px_34px_-16px_color-mix(in_srgb,var(--primary)_90%,transparent)] transition-all hover:shadow-[0_18px_40px_-14px_var(--primary)]"
            }
          >
            {agentPending ? (
              <Icon icon={StopIcon} className="h-4 w-4" />
            ) : (
              <Icon icon={ArrowUp01Icon} className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
});
