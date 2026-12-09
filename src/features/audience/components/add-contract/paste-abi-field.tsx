"use client";

import { Button } from "@/components/ui/button";

import type { PastedAbi } from "@/audience/utils/contract-index";

export interface PasteAbiFieldProps {
  value: string;
  onChange: (value: string) => void;
  check: PastedAbi;
  onRead: () => void;
  reading: boolean;
  /** The server's answer when it could not read the ABI. */
  error: string | null;
  /** How many events the last read found, or null before one. */
  found: number | null;
}

/** The fallback for an unverified contract: paste its ABI, read its events. */
export function PasteAbiField({
  value,
  onChange,
  check,
  onRead,
  reading,
  error,
  found,
}: PasteAbiFieldProps) {
  const local = value.trim() && !check.ok ? check.message : null;
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor="add-contract-abi"
        className="text-sm font-medium text-foreground"
      >
        Contract ABI
      </label>
      <textarea
        id="add-contract-abi"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={6}
        spellCheck={false}
        placeholder={'[{"type":"event","name":"Transfer","inputs":[…]}]'}
        className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
        aria-invalid={local || error ? true : undefined}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={`text-xs ${local || error ? "text-destructive" : "text-muted-foreground"}`}
        >
          {local ??
            error ??
            (found !== null
              ? `${found} event${found === 1 ? "" : "s"} found.`
              : "JSON from the explorer or your build artifacts, or event lines.")}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={onRead}
          disabled={!check.ok || reading}
        >
          {reading ? "Reading…" : "Read events"}
        </Button>
      </div>
    </div>
  );
}
