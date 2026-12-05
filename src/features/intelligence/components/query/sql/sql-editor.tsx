import {
  CheckmarkCircle02Icon,
  Copy01Icon,
  FlashIcon,
  PlayIcon as PlayGlyph,
  RefreshIcon,
  SourceCodeIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";

import { hugeicon } from "@/components/common";

import type { UseSqlRunResult } from "@/features/intelligence/hooks/use-sql-run";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const BoltIcon = hugeicon(FlashIcon, "BoltIcon");
const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");
const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ClipboardDocumentIcon = hugeicon(Copy01Icon, "ClipboardDocumentIcon");
const CodeBracketIcon = hugeicon(SourceCodeIcon, "CodeBracketIcon");
const PlayIcon = hugeicon(PlayGlyph, "PlayIcon");

interface SqlEditorProps {
  sql: UseSqlRunResult;
  /** Disables Run while any query (editor or agent) is in flight. */
  isRunning: boolean;
  /** The AI assist trigger, placed in the editor's header actions. */
  assistant: ReactNode;
}

/** The SQL editor card: header actions, text area, footer counts and validation issue. */
export function SqlEditor({ sql, isRunning, assistant }: SqlEditorProps) {
  const {
    sqlQuery,
    setSqlQuery,
    sqlCopied: copied,
    handleCopySql: onCopy,
    validateMutation,
    runMutation,
    validationIssue,
  } = sql;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-primary/20 bg-card shadow-[0_28px_80px_-48px_color-mix(in_srgb,var(--primary)_75%,transparent)] transition-shadow focus-within:shadow-[0_28px_90px_-40px_color-mix(in_srgb,var(--primary)_90%,transparent)]">
      {/* ambient glow */}
      <div className="ocs-anim-float-glow pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-primary/25 blur-3xl" />
      {/* editor window header */}
      <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-error/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-success/80" />
          </span>
          <div className="flex items-center gap-2">
            <CodeBracketIcon
              className="h-4 w-4 text-primary"
              aria-hidden="true"
            />
            <span className="font-mono text-xs text-link/90">query.sql</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onCopy}
            className="rounded-md p-1.5 text-primary transition-colors hover:bg-muted hover:text-foreground"
            aria-label={copied ? "Copied" : "Copy SQL"}
          >
            {copied ? (
              <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ClipboardDocumentIcon
                className="h-3.5 w-3.5"
                aria-hidden="true"
              />
            )}
          </button>

          {assistant}
          {(() => {
            const isValidated =
              !validateMutation.isPending &&
              validateMutation.data?.valid === true;
            return (
              <button
                onClick={() => validateMutation.mutate()}
                disabled={validateMutation.isPending}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                  isValidated
                    ? "border-success/40 bg-success-bg text-success hover:bg-success/20"
                    : "border-border bg-muted/50 text-link hover:bg-muted"
                }`}
              >
                {validateMutation.isPending ? (
                  <ArrowPathIcon
                    className="h-3.5 w-3.5 animate-spin text-primary"
                    aria-hidden="true"
                  />
                ) : isValidated ? (
                  <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <BoltIcon
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                )}
                {isValidated ? "Valid" : "Validate"}
              </button>
            );
          })()}
          <button
            onClick={() => runMutation.mutate()}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-[0_12px_30px_-12px_color-mix(in_srgb,var(--primary)_90%,transparent)] transition-all hover:bg-primary/90 hover:shadow-[0_16px_36px_-12px_var(--primary)] disabled:opacity-50"
          >
            {isRunning ? (
              <ArrowPathIcon
                className="h-3.5 w-3.5 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <PlayIcon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Run
          </button>
        </div>
      </div>
      {/* editor body */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 opacity-[0.13] [background-image:linear-gradient(color-mix(in_srgb,var(--primary)_18%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--primary)_18%,transparent)_1px,transparent_1px)] [background-size:22px_22px]" />
        {/* blockchain chain accent gutter */}
        <div className="pointer-events-none absolute inset-y-0 left-0 flex w-9 flex-col items-center justify-start gap-3 border-r border-border/60 bg-muted/20 py-4">
          {["g0", "g1", "g2", "g3", "g4", "g5"].map((k) => (
            <span key={k} className="h-1.5 w-1.5 rounded-full bg-primary/40" />
          ))}
        </div>
        <textarea
          aria-label="SQL query editor"
          value={sqlQuery}
          onChange={(e) => {
            setSqlQuery(e.target.value);
            // Editing invalidates the last validation → clear the check.
            if (validateMutation.data) validateMutation.reset();
          }}
          className="relative z-10 h-[260px] w-full resize-none bg-transparent py-4 pl-12 pr-4 font-mono text-sm leading-6 text-foreground caret-primary placeholder:text-muted-foreground/60 focus:outline-none"
          placeholder={`SELECT\n  wallet,\n  email\nFROM users\nLIMIT 50;`}
          spellCheck={false}
        />
      </div>
      {/* footer */}
      <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
        <span>Read-only SELECT against your organization data.</span>
        <span className="font-mono">
          {sqlQuery.length === 0
            ? "0 lines"
            : `${sqlQuery.split("\n").length} lines`}{" "}
          · {sqlQuery.length} chars
        </span>
      </div>
      {validationIssue ? (
        <div
          role="alert"
          className="relative border-t border-destructive/30 bg-destructive/5 px-4 py-2.5 text-xs text-destructive"
        >
          {validationIssue}
        </div>
      ) : null}
    </div>
  );
}
