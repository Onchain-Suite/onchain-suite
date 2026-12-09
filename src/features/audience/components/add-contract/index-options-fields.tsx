"use client";

import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import type { ContractIndexStartMode } from "@/audience/contracts";

interface StartModeOption {
  key: ContractIndexStartMode;
  title: string;
  blurb: string;
}

const MODES: StartModeOption[] = [
  {
    key: "deployment",
    title: "From deployment",
    blurb:
      "Every event since the contract was created. Large contracts take longer.",
  },
  {
    key: "latest",
    title: "From now",
    blurb: "Only events from the current block on.",
  },
  {
    key: "block",
    title: "From a block",
    blurb: "Start at a block number you choose.",
  },
];

export interface IndexOptionsFieldsProps {
  startMode: ContractIndexStartMode;
  onStartModeChange: (mode: ContractIndexStartMode) => void;
  startBlock: string;
  onStartBlockChange: (value: string) => void;
  startBlockValid: boolean;
  /** The deploy block when the lookup knew it, for the hint. */
  deployBlock: number | null;
  label: string;
  onLabelChange: (value: string) => void;
  labelPlaceholder: string;
}

/** Where indexing starts, and the label the contract shows under. */
export function IndexOptionsFields({
  startMode,
  onStartModeChange,
  startBlock,
  onStartBlockChange,
  startBlockValid,
  deployBlock,
  label,
  onLabelChange,
  labelPlaceholder,
}: IndexOptionsFieldsProps) {
  return (
    <div className="flex flex-col gap-4">
      <RadioGroup
        value={startMode}
        onValueChange={(v) => onStartModeChange(v as ContractIndexStartMode)}
        className="grid gap-2 sm:grid-cols-3"
        aria-label="Start indexing from"
      >
        {MODES.map((mode) => (
          <label
            key={mode.key}
            htmlFor={`add-contract-start-${mode.key}`}
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 transition-colors has-[[data-state=checked]]:border-primary"
          >
            <RadioGroupItem
              id={`add-contract-start-${mode.key}`}
              value={mode.key}
              className="mt-0.5"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">
                {mode.title}
              </span>
              <span className="text-xs text-muted-foreground">
                {mode.key === "deployment" && deployBlock !== null
                  ? `Deployed at block ${deployBlock.toLocaleString("en-US")}.`
                  : mode.blurb}
              </span>
            </span>
          </label>
        ))}
      </RadioGroup>

      {startMode === "block" ? (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="add-contract-start-block"
            className="text-sm font-medium text-foreground"
          >
            Start block
          </label>
          <Input
            id="add-contract-start-block"
            inputMode="numeric"
            value={startBlock}
            onChange={(e) =>
              onStartBlockChange(e.target.value.replace(/[^0-9]/g, ""))
            }
            placeholder="e.g. 19000000"
            className="max-w-60 font-mono"
            aria-invalid={!startBlockValid ? true : undefined}
          />
          {!startBlockValid ? (
            <p className="text-xs text-destructive">Enter a block number.</p>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="add-contract-label"
          className="text-sm font-medium text-foreground"
        >
          Label{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Input
          id="add-contract-label"
          value={label}
          onChange={(e) => onLabelChange(e.target.value)}
          placeholder={labelPlaceholder}
          maxLength={120}
        />
      </div>
    </div>
  );
}
