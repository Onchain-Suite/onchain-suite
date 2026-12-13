import { Input } from "@/components/ui/input";

import { FEE_RATE_HELP } from "@/settings/constants/contract-fee-rate";

export interface FeeRateInputProps {
  id: string;
  value: string;
  onChange: (next: string) => void;
  error?: string;
}

/**
 * Percent input for a contract's fee rate. People think in percent, the API
 * stores integer basis points; the conversion and its validation live in
 * `percentToBps` so this only renders.
 */
export function FeeRateInput({
  id,
  value,
  onChange,
  error,
}: FeeRateInputProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="relative">
        <Input
          id={id}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Fee rate (optional)"
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-help`}
          className="pr-8"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
          %
        </span>
      </div>
      <p
        id={`${id}-help`}
        className={
          error ? "text-xs text-destructive" : "text-xs text-muted-foreground"
        }
      >
        {error ?? FEE_RATE_HELP}
      </p>
    </div>
  );
}
