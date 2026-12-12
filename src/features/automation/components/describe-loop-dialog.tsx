"use client";

import { SparklesIcon as SparklesGlyph } from "@hugeicons/core-free-icons";
import { useState } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  DESCRIBE_LOOP_EXAMPLES,
  DESCRIBE_LOOP_MAX_LENGTH,
} from "../constants/describe-loop";
import { useDescribeLoop } from "../hooks/use-describe-loop";

const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");

export interface DescribeLoopDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * "Describe it": a natural-language box that calls the AI endpoint
 * (`POST /automations/describe`), turns the returned step DSL into a draft
 * Loop with the SAME `buildProtocolAutomation` builder the Plays use, creates
 * it, and opens the builder. The AI only ever emits real runtime triggers
 * (validated server-side); any field it can't fill is left blank for the user.
 */
export function DescribeLoopDialog({
  open,
  onOpenChange,
}: DescribeLoopDialogProps) {
  const [prompt, setPrompt] = useState("");
  const { describe, busy } = useDescribeLoop();

  const trimmed = prompt.trim();

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SparklesIcon aria-hidden="true" className="h-5 w-5 text-primary" />
            Describe your Loop
          </DialogTitle>
          <DialogDescription>
            Write the flow in a sentence or two. We will draft the trigger,
            timing and emails for you to adjust before anything goes live.
          </DialogDescription>
        </DialogHeader>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. When a wallet buys my token, wait an hour then send a thank-you email…"
          aria-label="Describe your Loop"
          rows={4}
          maxLength={DESCRIBE_LOOP_MAX_LENGTH}
          disabled={busy}
          className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-60"
        />

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            Try one of these
          </p>
          {DESCRIBE_LOOP_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              disabled={busy}
              onClick={() => setPrompt(example)}
              className="block w-full rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:border-border hover:bg-muted/60 hover:text-foreground disabled:opacity-60"
            >
              {example}
            </button>
          ))}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button disabled={!trimmed || busy} onClick={() => describe(trimmed)}>
            {busy ? "Drafting…" : "Draft my Loop"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
